// frontend/src/types/database.ts
// Auto-generated types for Supabase PostgreSQL schema

export type ServiceClass = 'A' | 'B' | 'C'
export type RequestStatus = 'draft' | 'submitted' | 'validating' | 'awaiting_info' | 'quoted' | 'approved' | 'preparing' | 'ready' | 'complete' | 'exception' | 'cancelled'
export type WorkflowLayer = 'intake' | 'decision' | 'workflow' | 'poc' | 'quote' | 'prep' | 'monitor' | 'owner'
export type WorkflowStatus = 'pending' | 'running' | 'done' | 'error' | 'skipped'
export type NotificationType = 'quote_sent' | 'missing_info' | 'approval_confirmed' | 'ready_for_production' | 'reminder' | 'escalation' | 'exception_alert' | 'completion'
export type DocType = 'quote' | 'intake_summary' | 'project_brief' | 'checklist' | 'draft_deliverable' | 'scope_statement' | 'assumptions_register' | 'evidence_request' | 'case_pack'

export interface ServiceCategory {
  id: string
  name: string
  slug: string
  description: string | null
  icon: string | null
  sort_order: number
}

export interface ServiceRule {
  id: string
  service_id: string
  rule_type: 'required_input' | 'optional_input' | 'required_upload' | 'optional_upload' | 'output' | 'exclusion' | 'assumption' | 'complexity_factor' | 'pricing_formula' | 'sla_rule' | 'escalation_rule'
  rule_key: string | null
  label: string
  description: string | null
  field_type: 'text' | 'textarea' | 'select' | 'number' | 'date' | 'file' | 'boolean' | null
  field_options: string[] | null
  is_required: boolean
  sort_order: number
}

export interface Service {
  id: string
  service_code: string
  name: string
  category_id: string | null
  class: ServiceClass
  description: string
  client_promise: string
  price_min: number
  price_max: number
  price_currency: string
  turnaround_days: number
  turnaround_label: string
  urgency_multiplier: number
  is_active: boolean
  sort_order: number
  created_at: string
  service_categories?: ServiceCategory
  service_rules?: ServiceRule[]
}

export interface Organisation {
  id: string
  name: string
  type: string
  ipa_number: string | null
  tin_number: string | null
  address: string | null
  province: string | null
  created_at: string
}

export interface Client {
  id: string
  user_id: string
  organisation_id: string | null
  full_name: string
  email: string
  phone: string | null
  role: 'client' | 'approver' | 'admin' | 'owner'
  is_active: boolean
  created_at: string
  organisations?: Organisation
}

export interface WorkflowState {
  id: string
  request_id: string
  layer: WorkflowLayer
  status: WorkflowStatus
  action: string
  payload: Record<string, any>
  error_msg: string | null
  retry_count: number
  started_at: string | null
  completed_at: string | null
  created_at: string
}

export interface Quote {
  id: string
  request_id: string
  version: number
  base_price: number
  urgency_uplift: number
  complexity_uplift: number
  discount: number
  total_price: number
  currency: string
  timeline_label: string
  valid_until: string | null
  scope_inclusions: string[]
  scope_exclusions: string[]
  assumptions: string[]
  payment_terms: string | null
  is_approved: boolean
  approved_at: string | null
  sent_at: string | null
  created_at: string
}

export interface Task {
  id: string
  request_id: string
  title: string
  description: string | null
  status: 'pending' | 'in_progress' | 'done' | 'blocked' | 'cancelled'
  due_at: string | null
  completed_at: string | null
  assigned_to: string | null
  is_client_action: boolean
  sort_order: number
  created_at: string
}

export interface GeneratedDocument {
  id: string
  request_id: string
  doc_type: DocType
  title: string
  storage_path: string | null
  html_content: string | null
  version: number
  generated_at: string
}

export interface Upload {
  id: string
  request_id: string
  client_id: string
  rule_id: string | null
  file_name: string
  file_size: number | null
  mime_type: string | null
  storage_path: string
  is_valid: boolean | null
  uploaded_at: string
}

export interface Request {
  id: string
  request_code: string
  client_id: string
  organisation_id: string | null
  service_id: string
  status: RequestStatus
  urgency_flag: boolean
  complexity_score: number
  quoted_price: number | null
  approved_price: number | null
  quoted_timeline: string | null
  scope_summary: string | null
  scope_version: number
  submission_target: string | null
  raw_inputs: Record<string, string>
  missing_items: string[]
  submitted_at: string | null
  quoted_at: string | null
  approved_at: string | null
  ready_at: string | null
  completed_at: string | null
  owner_notified_at: string | null
  created_at: string
  updated_at: string
  // Relations
  services?: Service
  clients?: Client
  quotes?: Quote[]
  workflow_states?: WorkflowState[]
  tasks?: Task[]
  generated_documents?: GeneratedDocument[]
  uploads?: Upload[]
}

export interface Database {
  public: {
    Tables: {
      organisations: { Row: Organisation; Insert: Partial<Organisation>; Update: Partial<Organisation> }
      clients: { Row: Client; Insert: Partial<Client>; Update: Partial<Client> }
      service_categories: { Row: ServiceCategory; Insert: Partial<ServiceCategory>; Update: Partial<ServiceCategory> }
      services: { Row: Service; Insert: Partial<Service>; Update: Partial<Service> }
      service_rules: { Row: ServiceRule; Insert: Partial<ServiceRule>; Update: Partial<ServiceRule> }
      requests: { Row: Request; Insert: Partial<Request>; Update: Partial<Request> }
      quotes: { Row: Quote; Insert: Partial<Quote>; Update: Partial<Quote> }
      workflow_states: { Row: WorkflowState; Insert: Partial<WorkflowState>; Update: Partial<WorkflowState> }
      tasks: { Row: Task; Insert: Partial<Task>; Update: Partial<Task> }
      generated_documents: { Row: GeneratedDocument; Insert: Partial<GeneratedDocument>; Update: Partial<GeneratedDocument> }
      uploads: { Row: Upload; Insert: Partial<Upload>; Update: Partial<Upload> }
    }
    Functions: {
      generate_request_code: { Args: {}; Returns: string }
      is_request_ready: { Args: { p_request_id: string }; Returns: boolean }
    }
  }
}
