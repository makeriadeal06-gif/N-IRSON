/**
 * NØIRSON System - Order Service Adapter
 * Bridges presentation code with the new Domain OrderService and Repository Layer.
 */

import { Order, OrderStatus } from '../types';
import { OrderService } from './domainServices';

export const orderService = {
  async listOrders(userProfile?: any): Promise<Order[]> {
    return await OrderService.listOrders(userProfile);
  },

  async getOrderById(id: string): Promise<Order | null> {
    return await OrderService.getOrderById(id);
  },

  async createOrder(order: Order): Promise<Order> {
    return await OrderService.createOrder(order);
  },

  async updateOrderProgress(id: string, progress: number): Promise<Order> {
    return await OrderService.updateOrderProgress(id, progress);
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    return await OrderService.updateOrderStatus(id, status);
  },

  async updateOrderFeatured(id: string, featured: boolean, metric?: string): Promise<Order> {
    return await OrderService.updateOrderFeatured(id, featured, metric);
  },

  async deleteOrder(id: string): Promise<void> {
    return await OrderService.deleteOrder(id);
  },

  async updateOrderResponsible(id: string, responsible: { name: string; role: string; avatar: string }): Promise<Order> {
    return await OrderService.updateOrderResponsible(id, responsible);
  },

  async updateOrderBudget(
    id: string, 
    budget: { 
      budgetDescription: string; 
      budgetValue: number; 
      budgetItems: { description: string; price: number }[];
      paymentPixKey: string;
      paymentQrCode: string;
    }
  ): Promise<Order> {
    return await OrderService.updateOrderBudget(id, budget);
  },

  async addOrderFile(id: string, file: any): Promise<Order> {
    return await OrderService.addOrderFile(id, file);
  }
};
