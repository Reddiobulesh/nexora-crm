import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import CustomerAccount from '../models/CustomerAccount.js';

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'nexora_crm_dev_secret_change_in_production';

export function signAuthToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function protectStaff(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.accountType !== 'staff') {
      return res.status(403).json({ message: 'Staff access required.' });
    }

    const user = await User.findById(decoded.id);
    if (!user || user.status !== 'Active') {
      return res.status(401).json({ message: 'Account inactive or not found.' });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient role permissions.' });
    }
    return next();
  };
}

export async function protectCustomer(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res
        .status(401)
        .json({ message: 'Customer portal authentication required.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.accountType !== 'customer') {
      return res
        .status(403)
        .json({ message: 'Customer portal token required.' });
    }

    const customer = await CustomerAccount.findById(decoded.id).populate(
      'assignedSalesRep',
      'name email phone jobTitle department'
    );
    if (!customer || !customer.isActive) {
      return res
        .status(401)
        .json({ message: 'Customer account inactive or not found.' });
    }

    req.customer = customer;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session.' });
  }
}
