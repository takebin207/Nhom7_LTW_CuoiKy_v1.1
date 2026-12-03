import type { UserDoc } from '../models/User.js';

// gan them req.user sau khi qua middleware requireAuth
declare global {
  namespace Express {
    interface Request {
      user?: UserDoc;
    }
  }
}

export {};
