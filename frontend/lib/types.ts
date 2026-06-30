export type LeadStatus = 'sent' | 'unsent' | 'duplicate' | 'failed';

export interface AdminUser {
  id: number;
  email: string;
  name: string | null;
}

export interface Client {
  id: number;
  name: string;
  active: boolean;
  dailyCap: number;
  timezone: string;
  openTime: string;
  closeTime: string;
  workingDays: string;
  createdAt: string;
  _count?: { leads: number };
}

export interface Form {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
  distribution?: Distribution | null;
}

export interface DistributionClient {
  id: number;
  distributionId: number;
  clientId: number;
  percentage: number;
  active: boolean;
  client: Client;
}

export interface Distribution {
  id: number;
  name: string;
  formId: number;
  createdAt: string;
  form?: Form;
  clients?: DistributionClient[];
}

export interface Lead {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  ipAddress: string | null;
  formName: string;
  status: LeadStatus;
  clientId: number | null;
  createdAt: string;
  client?: { id: number; name: string } | null;
}

export interface LeadStats {
  totalLeads: number;
  totalClients: number;
  byStatus: Record<LeadStatus, number>;
  hasForm: boolean;
  hasDistribution: boolean;
}
