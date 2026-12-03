import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { isTokenRevoked } from '../services/tokenService.js';
import UserRepository from '../repositories/UserRepository.js';
import { errorResponse } from '../utils/apiResponse.js';

const NEXUS_ISSUER='https://nexusgate.wajeehcodes.com';
const NEXUS_AUDIENCE='wajeeh-codes-apps';

async function resolveNexusUser(claims) {
  const nexusId=String(claims.sub||'');
  const email=String(claims.email||'').trim().toLowerCase();
  if(!/^\d+$/.test(nexusId)||!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const error=new Error('Invalid Nexus Gate account token.');error.status=401;throw error;
  }
  let user=await UserRepository.findByNexusId(nexusId);
  if(user)return user;
  const existing=await UserRepository.findByEmail(email);
  if(existing) {
    if(existing.nexus_user_id && String(existing.nexus_user_id)!==nexusId) {
      const error=new Error('This ForgeFlow email is already linked to another Wajeeh Codes account.');error.status=409;throw error;
    }
    return UserRepository.linkNexusId(existing.id,nexusId);
  }
  const passwordHash=await bcrypt.hash(randomBytes(48).toString('hex'),12);
  try {
    const created=await UserRepository.create({
      name:String(claims.name||email.split('@')[0]).trim().slice(0,150)||email.split('@')[0],
      email,
      passwordHash,
      role:'user'
    });
    return await UserRepository.linkNexusId(created.id,nexusId);
  } catch(error) {
    const linked=await UserRepository.findByNexusId(nexusId);
    if(linked)return linked;
    throw error;
  }
}

export async function authenticate(req,res,next) {
  try {
    const authorization=req.headers.authorization;
    if(typeof authorization!=='string'||!authorization.startsWith('Bearer ')) {
      return errorResponse(res,'Authentication required. Please log in.',401);
    }
    const token=authorization.slice(7).trim();
    if(!token||token.includes(' '))return errorResponse(res,'Invalid authentication token.',401);
    if(await isTokenRevoked(token))return errorResponse(res,'Your session has been logged out. Please sign in again.',401);

    let decoded;
    let isNexusToken=false;
    try {
      decoded=jwt.verify(token,env.jwt.secret,{issuer:NEXUS_ISSUER,audience:NEXUS_AUDIENCE,algorithms:['HS256']});
      isNexusToken=true;
    } catch {
      try {
        decoded=jwt.verify(token,env.jwt.secret,{issuer:'forgeflow-api',algorithms:['HS256']});
      } catch(error) {
        const message=error.name==='TokenExpiredError'?'Your session has expired. Please log in again.':'Invalid authentication token.';
        return errorResponse(res,message,401);
      }
    }

    let user;
    if(isNexusToken) {
      if(!Number.isInteger(decoded.exp))return errorResponse(res,'Invalid authentication token.',401);
      user=await resolveNexusUser(decoded);
    } else {
      if(typeof decoded.userId!=='string'||!decoded.userId||!Number.isInteger(decoded.exp))return errorResponse(res,'Invalid authentication token.',401);
      user=await UserRepository.findById(decoded.userId);
    }
    if(!user)return errorResponse(res,'User account not found. Please log in again.',401);
    req.user=user;
    req.authToken=token;
    req.authTokenExpiresAt=new Date(decoded.exp*1000);
    return next();
  } catch(error) { return next(error); }
}
