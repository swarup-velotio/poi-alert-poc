import * as dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  defaultRefreshFrequencyMinutes: parseInt(
    process.env.DEFAULT_REFRESH_FREQUENCY_MINUTES || '60',
    10
  ),
  logLevel: process.env.LOG_LEVEL || 'info',
  defaultChannels: ['email', 'slack']
};

