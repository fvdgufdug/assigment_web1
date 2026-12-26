import * as externalService from '../services/external.service.js';

export async function getExchangeRate(req, res, next) {
  try {
    const data = await externalService.getExchangeRate({
      base: req.query.base || req.query.query,
      to: req.query.to || 'EUR'
    });
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}
