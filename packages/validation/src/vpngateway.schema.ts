import { array, object, string } from 'yup';

const maxLength = 255;
const maxLengthMessage = 'Length must be 255 characters or less.';

export const updateVPNGatewaySchema = object({
  label: string()
    .min(3, 'VPN Gateway name must have at least 3 characters.')
    .max(maxLength, maxLengthMessage)
    .optional(),
  description: string().max(maxLength, maxLengthMessage).optional(),
  tags: array().of(string()).optional(),
  logs: object().optional(),
});
