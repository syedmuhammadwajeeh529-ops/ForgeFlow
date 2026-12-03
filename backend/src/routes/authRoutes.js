import { Router } from 'express';
import { getCurrentUser, logout } from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
const router=Router();
// Identity creation and credential verification are centralized in Nexus Gate.
const retired=(_req,res)=>res.status(410).json({
  success:false,
  message:'Sign-in and registration are managed by Nexus Gate. Use the Wajeeh Codes sign-in page.'
});
router.post('/register',retired);
router.post('/login',retired);
router.get('/me',authenticate,getCurrentUser);
router.post('/logout',authenticate,logout);
export default router;
