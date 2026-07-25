import { OrderRepository, ProjectRepository } from '../repositories';


export interface AuditEntry {
  orderId: string;
  orderProjectId: string;
  projectExists: boolean;
  status: 'VÁLIDO' | 'INVÁLIDO';
}

export const AuditService = {
  async validateProjectLinks(): Promise<AuditEntry[]> {
    const results: AuditEntry[] = [];

    const orders = await OrderRepository.list();

    for (const order of orders) {
      if (!order.projectId) {
        results.push({
          orderId: order.id,
          orderProjectId: order.projectId || '',
          projectExists: false,
          status: 'INVÁLIDO',
        });
        console.warn(`Auditoria: Pedido ${order.id} não possui projectId.`);
        continue;
      }

      const project = await ProjectRepository.getById(order.projectId);
      const exists = project !== null;

      results.push({
        orderId: order.id,
        orderProjectId: order.projectId,
        projectExists: exists,
        status: exists ? 'VÁLIDO' : 'INVÁLIDO',
      });

      if (!exists) {
        console.warn(`Auditoria: Pedido ${order.id} → Projeto ${order.projectId} → INEXISTENTE`);
      }
    }

    const invalidCount = results.filter(r => r.status === 'INVÁLIDO').length;
    console.log(`[Auditoria] Total: ${results.length} | Válidos: ${results.length - invalidCount} | Inválidos: ${invalidCount}`);
    console.table(results);

    return results;
  }
};
