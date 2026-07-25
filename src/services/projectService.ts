/**
 * NØIRSON System - Project Service Adapter
 * Bridges presentation code with the new Domain ProjectService and Repository Layer.
 */

import { Project } from '../types';
import { ProjectService } from './domainServices';
import { ProjectStatus } from '../enums';
import type { Project as DomainProject } from '../entities';

function mapToPresentation(p: DomainProject): Project {
  return {
    id: p.id,
    name: p.name,
    clientId: p.clientId,
    clientName: p.clientName,
    description: p.description,
    category: p.category,
    startDate: new Date(p.startDate).toLocaleDateString('pt-BR'),
    endDate: p.endDate ? new Date(p.endDate).toLocaleDateString('pt-BR') : undefined,
    status: p.status as unknown as Project['status'],
    budget: p.budget,
    coverImage: p.coverImage,
    beforeImage: p.beforeImage,
    duringImage: p.duringImage,
    afterImage: p.afterImage,
    updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : undefined,
  };
}

export const projectService = {
  async listProjects(): Promise<Project[]> {
    const domainProjects = await ProjectService.listProjects();
    return domainProjects.map(mapToPresentation);
  },

  async getProjectById(id: string): Promise<Project | null> {
    const p = await ProjectService.getProjectById(id);
    if (!p) return null;
    return mapToPresentation(p);
  },

  async createProject(project: Omit<Project, 'id'>): Promise<Project> {
    const created = await ProjectService.createProject({
      name: project.name,
      clientId: project.clientId,
      clientName: project.clientName,
      description: project.description,
      category: project.category || 'Outros',
      startDate: new Date().toISOString(),
      status: project.status as ProjectStatus || ProjectStatus.PLANNING,
      budget: project.budget
    });
    return mapToPresentation(created);
  }
};
