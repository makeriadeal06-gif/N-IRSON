import { db } from '../services/firebase';
import { collection, getDocs, doc, setDoc, updateDoc } from 'firebase/firestore';
import { generateProjectId } from './idGenerator';

function getCategoryFromProjectName(projectName: string): string {
  const projLower = (projectName || '').toLowerCase();
  if (projLower.includes('subestação') || projLower.includes('elétr') || projLower.includes('subestacao')) {
    return 'Engenharia Elétrica';
  } else if (projLower.includes('médico') || projLower.includes('eletrôn') || projLower.includes('pcb') || projLower.includes('placa')) {
    return 'Eletrônica Avançada';
  } else if (projLower.includes('braço') || projLower.includes('automação') || projLower.includes('automacao') || projLower.includes('robô') || projLower.includes('robo')) {
    return 'Robótica & Automação';
  } else if (projLower.includes('cad') || projLower.includes('impressão') || projLower.includes('impressao') || projLower.includes('3d')) {
    return 'Projetos CAD e Impressão 3D';
  }
  return 'Outros';
}

export async function migrateOrdersToProjects() {
  if (!db) {
    console.warn('[Migration] Firebase DB não inicializado. Ignorando migração.');
    return { migratedOrders: 0, createdProjects: 0 };
  }

  try {
    console.log('[Migration] Iniciando verificação de Orders órfãs de Project...');
    const ordersCol = collection(db, 'orders');
    const snapshot = await getDocs(ordersCol);
    
    let migratedCount = 0;
    let projectsCreatedCount = 0;

    for (const docSnap of snapshot.docs) {
      const orderData = docSnap.data();
      const orderId = docSnap.id;
      
      if (!orderData.projectId) {
        console.log(`[Migration] Ordem ${orderId} sem projectId encontrada. Criando novo Project...`);
        
        const newProjId = generateProjectId();
        const nowStr = new Date().toISOString();

        // Create Project Document
        const projectDoc = {
          name: orderData.project || 'Projeto Sem Nome',
          clientId: orderData.clientId || 'unknown',
          clientName: orderData.client || 'Cliente NØIRSON',
          description: orderData.description || '',
          category: getCategoryFromProjectName(orderData.project),
          startDate: orderData.startDate || nowStr,
          status: 'planning',
          coverImage: orderData.coverImage || '',
          beforeImage: orderData.beforeImage || '',
          duringImage: orderData.duringImage || '',
          afterImage: orderData.afterImage || '',
          createdAt: orderData.createdAt || orderData.startDate || nowStr,
          updatedAt: nowStr
        };

        const projectRef = doc(db, 'projects', newProjId);
        await setDoc(projectRef, projectDoc);
        projectsCreatedCount++;

        // Update Order Document
        const orderRef = doc(db, 'orders', orderId);
        await updateDoc(orderRef, { projectId: newProjId });
        migratedCount++;

        console.log(`[Migration] Ordem ${orderId} associada com sucesso ao novo projeto ${newProjId}.`);
      }
    }

    console.log(`[Migration] Migração concluída: ${migratedCount} ordens migradas. ${projectsCreatedCount} projetos criados.`);
    return { migratedOrders: migratedCount, createdProjects: projectsCreatedCount };
  } catch (error) {
    console.error('[Migration] Erro ao executar migração de projetos:', error);
    return { migratedOrders: 0, createdProjects: 0 };
  }
}
