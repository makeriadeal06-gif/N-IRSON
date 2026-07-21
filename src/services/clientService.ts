/**
 * NØIRSON System - Client Service Adapter
 * Bridges presentation code with the new Domain ClientService and Repository Layer.
 */

import { Client } from '../types';
import { ClientService } from './domainServices';
import { saveBasicClientData } from '../lib/firebase';

export const clientService = {
  saveBasicClientData,

  async listClients(userProfile?: any): Promise<Client[]> {

    return await ClientService.listClients(userProfile);
  },

  async getClientById(id: string): Promise<Client | null> {
    return await ClientService.getClientById(id);
  },

  async getClientByEmail(email: string): Promise<Client | null> {
    return await ClientService.getClientByEmail(email);
  },

  async createClient(client: Omit<Client, 'id' | 'projectsCount'>): Promise<Client> {
    return await ClientService.createClient({
      ...client,
      status: client.status || 'active'
    });
  },

  async updateClient(id: string, updates: Partial<Client>): Promise<Client> {
    return await ClientService.updateClient(id, updates);
  }
};
