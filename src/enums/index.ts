/**
 * NØIRSON System - Domain Enums
 */

export enum UserRole {
  ADMIN = 'admin',
  CLIENT = 'client',
  TECHNICIAN = 'technician',
  MANAGER = 'manager'
}

export enum OrderStatus {
  EXECUCAO = 'execucao',
  ANALISE = 'analise',
  CONCLUIDO = 'concluido',
  IMPEDIDO = 'impedido',
  AGUARDANDO_PAGAMENTO = 'aguardando_pagamento'
}

export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum NotificationType {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
  ALERT = 'alert'
}

export enum MessageType {
  TEXT = 'text',
  ATTACHMENT = 'attachment',
  SYSTEM = 'system'
}

export enum FileType {
  PDF = 'pdf',
  DWG = 'dwg',
  XLSX = 'xlsx',
  ZIP = 'zip',
  IMAGE = 'image',
  OTHER = 'other'
}

export enum ProjectStatus {
  PLANNING = 'planning',
  EXECUTION = 'execution',
  DELIVERED = 'delivered',
  ON_HOLD = 'on_hold'
}

export enum ServiceCategory {
  PCB = 'pcb',
  CAD = 'cad',
  AUTO = 'auto',
  MANUTENCAO = 'manutencao',
  INSTALACAO = 'instalacao'
}
