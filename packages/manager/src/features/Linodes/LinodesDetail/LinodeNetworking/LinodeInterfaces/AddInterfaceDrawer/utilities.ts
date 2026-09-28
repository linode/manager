import {
  CreateLinodeInterfaceSchema,
  CreateVPCInterfaceSchema,
} from '@linode/validation';
import { array, boolean, number, object, string } from 'yup';

import type { InferType } from 'yup';

export const CreateLinodeInterfaceFormSchema =
  CreateLinodeInterfaceSchema.concat(
    object({
      firewall_id: number().required(
        'Select an option or create a new Firewall.'
      ),
      purpose: string()
        .oneOf(['vpc', 'vlan', 'public'])
        .required('You must selected an Interface type.'),
      // Overrides the base API `rdma_vpc` shape: the LinodeCreate form
      // tracks aggregate UI-only state here (see `RDMAVPCInterface`)
      // rather than a single API interface's VPC connection.
      rdma_vpc: object({
        auto_assign_ipv4: boolean().required(),
        gpu_count: number().required(),
        ipv4_addresses: array(string().defined()).required(),
        subnet_id: number().defined(),
        vpc_id: number().defined(),
      })
        .optional()
        .nullable()
        .default(undefined),
      vpc: CreateVPCInterfaceSchema.concat(
        object({ vpc_id: number().required('VPC is required.') })
      )
        .optional()
        .nullable()
        .default(null),
    })
  );

export type CreateInterfaceFormValues = InferType<
  typeof CreateLinodeInterfaceFormSchema
>;
