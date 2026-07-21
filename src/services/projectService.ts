/**
 * NØIRSON System - Project Service Adapter
 * Bridges presentation code with the new Domain ProjectService and Repository Layer.
 */

import { Project } from '../types';
import { ProjectService } from './domainServices';
import { ProjectStatus } from '../enums';

export const projectService = {
  async listProjects(): Promise<Project[]> {
    const domainProjects = await ProjectService.listProjects();
    return domainProjects.map(p => ({
      ...p,
      startDate: new Date(p.startDate).toLocaleDateString('pt-BR'),
      endDate: p.endDate ? new Date(p.endDate).toLocaleDateString('pt-BR') : undefined
    }));
  },

  async getProjectById(id: string): Promise<Project | null> {
    const p = await ProjectService.getProjectById(id);
    if (!p) return null;
    return {
      ...p,
      startDate: new Date(p.startDate).toLocaleDateString('pt-BR'),
      endDate: p.endDate ? new Date(p.endDate).toLocaleDateString('pt-BR') : undefined
    };
  },

  async createProject(project: Omit<Project, 'id'>): Promise<Project> {
    const created = await ProjectService.createProject({
      name: project.name,
      clientId: project.clientId,
      clientName: project.clientName,
      description: project.description,
      startDate: new Date().toISOString(),
      status: project.status as ProjectStatus || ProjectStatus.PLANNING,
      budget: project.budget
    });
    return {
      ...created,
      startDate: new Date(created.startDate).toLocaleDateString('pt-BR'),
      endDate: created.endDate ? new Date(created.endDate).toLocaleDateString('pt-BR') : undefined,
      status: created.status as any
    };
  }
};
