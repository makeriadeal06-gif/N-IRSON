# Guia de Configuração e Inicialização — Cloud Firestore (GX Services)

Este documento descreve a especificação de arquitetura de dados e o procedimento de inicialização (seeding) para o **Cloud Firestore** no sistema **GX Services**. A modelagem foi planejada em alinhamento rigoroso com as políticas de controle de acesso baseado em atributos (ABAC) e regras de validação declaradas em `firestore.rules`.

---

## 📌 1. Visão Geral da Arquitetura de Dados

O banco de dados utiliza uma modelagem NoSQL semiestruturada com coleções de nível superior. As datas são armazenadas nativamente como o tipo `timestamp` do Firestore para garantir integridade temporal (validação por `request.time`). 

A consistência de tipos e a validação de segurança são executadas em duas frentes:
1. **Client-Side/Application Layer**: Através de Mappers especializados (`src/mappers/index.ts`) que convertem formatos ISO/Date e objetos de domínio para a escrita no Firestore.
2. **Database Security Rules**: Através das regras declaradas em `firestore.rules` que validam esquemas rígidos via funções (`isValidUser`, `isValidAuditLog`, etc.) antes de permitir qualquer inserção ou atualização (`write` / `update`).

---

## 🗄️ 2. Especificação Detalhada das Coleções

Abaixo estão descritas as estruturas de campos necessárias para que as operações de escrita sejam validadas com sucesso pelas regras do banco de dados.

### 2.1. Usuários (`users/{userId}`)
Armazena perfis de usuários com funções de RBAC (`role`).
* **Validador Associado**: `isValidUser(data)`
* **Regra Rígida**: O criador de um perfil só pode atribuir o cargo `client` a si mesmo, ativando a conta (`active == true`). Upgrades de cargos para `admin`, `manager` ou `technician` exigem contas administrativas autorizadas.

| Campo | Tipo Firestore | Obrigatório? | Descrição |
| :--- | :--- | :---: | :--- |
| `uid` | `string` | Sim | UID exclusivo do Firebase Authentication. |
| `name` | `string` | Não | Nome completo do usuário. |
| `email` | `string` | Sim | E-mail associado. |
| `role` | `string` | Sim | Cargo no sistema: `"admin"`, `"manager"`, `"technician"`, `"client"`. |
| `active` | `boolean` | Sim | Flag indicando se a conta está ativa. |
| `avatar` | `string` | Não | URL pública da foto de perfil. |
| `phone` | `string` | Não | Telefone para contato. |
| `clientCompany` | `string` | Não | Nome da empresa se for cliente corporativo. |
| `permissions` | `map` | Não | Mapa detalhado com booleanos de permissões modulares. |
| `createdAt` | `timestamp` | Sim | Data e hora de criação do perfil. |
| `lastLogin` | `timestamp` | Não | Data e hora do último acesso do usuário. |
| `updatedAt` | `timestamp` | Não | Data da última atualização de cadastro. |

---

### 2.2. Clientes Corporativos (`clients/{clientId}`)
Registra perfis de empresas parceiras atendidas.
* **Validador Associado**: Apenas Gerentes (`isManager`) ou Administradores (`isAdmin`) têm acesso de escrita.

| Campo | Tipo Firestore | Obrigatório? | Descrição |
| :--- | :--- | :---: | :--- |
| `name` | `string` | Sim | Nome de contato principal. |
| `companyName` | `string` | Sim | Razão social ou nome corporativo. |
| `cnpj` | `string` | Sim | CNPJ no formato brasileiro `XX.XXX.XXX/XXXX-XX`. |
| `email` | `string` | Sim | E-mail corporativo de contato. |
| `phone` | `string` | Sim | Telefone corporativo principal. |
| `status` | `string` | Sim | Estado cadastral: `"active"` ou `"inactive"`. |
| `projectsCount` | `number` | Sim | Contador em cache dos projetos ativos deste cliente. |
| `createdAt` | `timestamp` | Sim | Data e hora de cadastro. |

---

### 2.3. Projetos (`projects/{projectId}`)
Agrupador mestre de ordens de serviço.
* **Validador Associado**: Criação e edição restrita a gerentes e administradores. Visualização autorizada a técnicos designados (`technicianId`, `responsibleId`, `assignedTo`) ou ao cliente titular.

| Campo | Tipo Firestore | Obrigatório? | Descrição |
| :--- | :--- | :---: | :--- |
| `name` | `string` | Sim | Nome descritivo do projeto. |
| `clientId` | `string` | Sim | ID de referência da coleção `/clients`. |
| `clientName` | `string` | Sim | Nome corporativo do cliente associado. |
| `description` | `string` | Sim | Resumo descritivo do escopo. |
| `startDate` | `timestamp` | Sim | Data estimada/real de início. |
| `endDate` | `timestamp` | Não | Data prevista de encerramento do escopo. |
| `status` | `string` | Sim | Status do projeto: `"planning"`, `"execution"`, `"delivered"`, `"on_hold"`. |
| `budget` | `number` | Não | Verba/orçamento destinado. |
| `createdAt` | `timestamp` | Sim | Data e hora de criação. |

---

### 2.4. Ordens de Serviço (`orders/{orderId}`)
O coração operacional do sistema (Labor Tickets / OS).
* **Validador Associado**: Técnicos designados podem atualizar as etapas e anexar arquivos, mas campos financeiros (`budget`, `price`, `value`) e campos administrativos (`priority`, `client`, `project`, `limitDate`) são **estritamente imutáveis** para não-gerentes na regra de atualização (`update`).

| Campo | Tipo Firestore | Obrigatório? | Descrição |
| :--- | :--- | :---: | :--- |
| `project` | `string` | Sim | Título do projeto vinculado. |
| `projectId` | `string` | Não | ID do projeto no Firestore. |
| `client` | `string` | Sim | Nome do cliente associado. |
| `clientId` | `string` | Não | ID do cliente no Firestore. |
| `status` | `string` | Sim | Progresso da OS: `"analise"`, `"execucao"`, `"concluido"`, `"impedido"`. |
| `priority` | `string` | Sim | Severidade: `"low"`, `"medium"`, `"high"`, `"critical"`. |
| `limitDate` | `timestamp` | Sim | Prazo contratual de entrega da OS. |
| `startDate` | `timestamp` | Sim | Data real/estimada de início. |
| `lastUpdate` | `timestamp` | Sim | Marca temporal da última atualização de estado. |
| `progress` | `number` | Sim | Percentual numérico do progresso geral (0 a 100). |
| `description` | `string` | Sim | Descrição ou laudo técnico. |
| `responsible` | `map` | Sim | Mapa contendo `id`, `name`, `role`, `avatar`, `quote`. |
| `files` | `array` | Sim | Lista de mapas representando os arquivos anexados à OS. |
| `steps` | `array` | Sim | Lista de fases operacionais da OS. |
| `timeline` | `array` | Sim | Histórico cronológico das ações da OS. |
| `createdAt` | `timestamp` | Sim | Data de abertura. |

---

### 2.5. Catálogo de Serviços (`services/{serviceId}`)
Serviços oferecidos na assistência e manutenção técnica.

| Campo | Tipo Firestore | Obrigatório? | Descrição |
| :--- | :--- | :---: | :--- |
| `name` | `string` | Sim | Nome da especialidade/serviço. |
| `category` | `string` | Sim | Categoria: `"manutencao"`, `"instalacao"`, `"calibracao"`, `"consultoria"`, `"outro"`. |
| `description` | `string` | Sim | Resumo das atividades contempladas. |
| `basePrice` | `number` | Sim | Preço básico de referência. |
| `estimatedHours` | `number` | Sim | Estimativa padrão de horas técnicas para execução. |
| `active` | `boolean` | Sim | Indica se está elegível para novos chamados. |
| `createdAt` | `timestamp` | Sim | Timestamp de cadastro. |

---

### 2.6. Arquivos e Documentos (`files/{fileId}`)
Anexos adicionados a ordens de serviço.
* **Validador Associado**: Somente gerentes ou o usuário que enviou o arquivo (`uploadedBy == request.auth.uid`) têm direitos de escrita.

| Campo | Tipo Firestore | Obrigatório? | Descrição |
| :--- | :--- | :---: | :--- |
| `name` | `string` | Sim | Nome original do arquivo físico. |
| `url` | `string` | Sim | Endereço remoto de hospedagem (Cloud Storage). |
| `type` | `string` | Sim | Tipo: `"pdf"`, `"image"`, `"document"`, `"spreadsheet"`, `"cad"`, `"zip"`, `"other"`. |
| `extension` | `string` | Sim | Extensão identificadora do arquivo (ex: `dwg`). |
| `size` | `string` | Sim | Tamanho do arquivo formatado (ex: `1.4 MB`). |
| `uploadedBy` | `string` | Sim | UID do operador que anexou o arquivo. |
| `orderId` | `string` | Não | ID opcional da OS vinculada. |
| `projectId` | `string` | Não | ID opcional do Projeto vinculado. |
| `createdAt` | `timestamp` | Sim | Momento de upload. |

---

### 2.7. Logs de Auditoria (`audit_logs/{auditId}`)
Histórico de transações críticas.
* **Validador Associado**: `isValidAuditLog(data)`
* **Regras Rígidas**: Os IDs devem coincidir com o padrão estatutário `"^AUD-[0-9]+$"`. Atualizações e exclusões são **bloqueadas perpetuamente** (`allow update, delete: if false;`). O emissor do log deve ser `"system"` ou o UID logado atual do Auth.

| Campo | Tipo Firestore | Obrigatório? | Descrição |
| :--- | :--- | :---: | :--- |
| `user` | `string` | Sim | UID do autor da mudança ou o valor `"system"`. |
| `action` | `string` | Sim | Descritivo da alteração feita (ex: `"database_initialization"`). |
| `resource` | `string` | Sim | Caminho/entidade afetada pelo evento. |
| `before` | `map` | Não | Estado do objeto antes da mutação. |
| `after` | `map` | Não | Estado do objeto após a mutação. |
| `createdAt` | `timestamp` | Sim | Data/hora autenticada do evento. |
| `ip` | `string` | Não | Endereço IP de origem. |
| `device` | `string` | Não | Detalhes do User-Agent. |

---

## 🚀 3. Inicialização Automatizada (Seeding)

Para facilitar a preparação do ambiente de desenvolvimento e produção, disponibilizamos um script programático estruturado em `/src/utils/seedFirestore.ts`.

Ele realiza um carregamento transacional via **`writeBatch`** do Firestore para popular o banco de dados em uma única transação atômica.

### Como Executar a Inicialização

Você pode importar e executar o seeder diretamente a partir de um botão administrativo do portal ou como parte de uma rotina de desenvolvimento:

```typescript
import { seedFirestoreDatabase } from './utils/seedFirestore';

async function handleDatabaseBootstrap() {
  console.log('Iniciando carga de dados no Cloud Firestore...');
  const result = await seedFirestoreDatabase();
  
  if (result.success) {
    alert(`Sucesso! ${result.count} documentos de teste foram provisionados de acordo com as regras.`);
  } else {
    alert(`Erro no provisionamento: ${result.error}`);
  }
}
```

#### Usuários de Teste Provisionados
O script insere perfis alinhados com os testes do Red Team do Firestore:
1. **Administrador**: `makeriadeal06@gmail.com` (UID: `admin_user_id`)
2. **Gerente**: `gerente@gxservices.com.br` (UID: `manager_user_id`)
3. **Técnico**: `tecnico@gxservices.com.br` (UID: `technician_user_id`)
4. **Cliente**: `cliente@provedor.com.br` (UID: `client_user_id`)

---

## 🔒 4. Checklist de Segurança para Novas Escritas

Para garantir que novos códigos que manipulam o banco de dados não caiam em bloqueios de segurança (`PERMISSION_DENIED`), certifique-se de:

1. **Uso de Timestamps**: Nunca use strings brutas ISO para datas de criação/atualização de registros de auditoria e usuários. Utilize objetos de data Javascript (`new Date()`) que o SDK do Firebase converte nativamente para o tipo `timestamp` do Firestore.
2. **Campos Obrigatórios**: Ao adicionar um usuário, envie sempre `uid`, `email`, `role`, `active` e `createdAt` para atender aos requisitos de validação da função `isValidUser`.
3. **Log de Auditoria**: Sempre use o formato de ID `AUD-XXXX` ao registrar novos logs de auditoria na coleção `/audit_logs`.
4. **Identidade**: Lembre-se de que o campo `uploadedBy` de documentos anexados (`/files`) e o campo `sender` em mensagens (`/messages`) precisam sempre corresponder ao `request.auth.uid` do usuário autenticado no momento do envio.
