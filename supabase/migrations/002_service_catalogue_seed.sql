-- ============================================================
-- AIBS SDOS — Service Catalogue Seed Data
-- Migration 002 — 10 MVP Services with full rule definitions
-- ============================================================

-- ============================================================
-- INSERT SERVICES
-- ============================================================
insert into services (service_code, name, category_id, class, description, client_promise, price_min, price_max, turnaround_days, turnaround_label, urgency_multiplier, sort_order)
select
  s.service_code, s.name,
  sc.id as category_id,
  s.class, s.description, s.client_promise,
  s.price_min, s.price_max, s.turnaround_days, s.turnaround_label, s.urgency_multiplier, s.sort_order
from (values
  ('S-1.02',  'AI Invoice Generator',                  'AI Automation & Workflow',           'A', 'Smart GST-compliant invoicing with BSP/Kina Bank formatting and IRC compliance baked in.',            'Receive a production-ready invoice template system within 3 business days.',        1500,  3500,  3,  '3 business days',    1.4, 1),
  ('S-1.05',  'AI Workflow Automation',                'AI Automation & Workflow',           'B', 'End-to-end business process automation — approvals, notifications, data routing across systems.',      'Fully mapped and automated workflow delivered within 7–14 business days.',          3000,  9000,  10, '7–14 business days',  1.5, 2),
  ('S-2.01',  'Executive KPI Dashboard',               'Business Intelligence & Dashboards', 'A', 'Live org-wide performance metrics for C-suite visibility — real-time data connections.',              'Production-ready dashboard connected to your data within 7 business days.',         5000,  15000, 7,  '7 business days',    1.4, 3),
  ('S-3.03',  'Payroll & Leave Management System',     'HR & People Systems',                'A', 'PNG-compliant payroll with Nasfund, IRC PAYE, and leave accrual calculations.',                        'Fully operational payroll system within 10 business days.',                        5000,  14000, 10, '10 business days',   1.35,4),
  ('S-5.09',  'ISO Documentation Suite',               'Document, Compliance & Legal Tech',  'A', 'Complete ISO 9001/45001/27001 policy and procedure sets — satisfies DICT vendor requirement.',         'Full policy and procedure document suite delivered in 10 business days.',           6000,  18000, 10, '10 business days',   1.3, 5),
  ('S-8.01',  'Microsoft 365 Health Check',            'ICT Infrastructure & Digital Transformation', 'A', 'M365 tenant audit, security baseline, Entra ID optimisation — DICT Digital Standards aligned.', 'Full audit report with remediation roadmap in 5 business days.',             3500,  8000,  5,  '5 business days',    1.35,6),
  ('S-8.04',  'Cybersecurity Risk Assessment',         'ICT Infrastructure & Digital Transformation', 'B', 'Threat landscape assessment aligned to PNG NCSC and National Cybersecurity Policy.',              'Full risk assessment with NCSC-ready findings in 10 business days.',               5000,  14000, 10, '10 business days',   1.5, 7),
  ('S-9.01',  'Governance-as-a-Service Retainer',      'Governance & Public Sector',         'B', 'Ongoing governance advisory with policy, compliance, and reporting support — monthly retainer.',       'Dedicated governance advisory capacity from Day 1 of retainer activation.',         5000,  12000, 5,  'Starts within 5 business days', 1.0, 8),
  ('S-9.02',  'AI Policy Drafting Tool',               'Governance & Public Sector',         'B', 'Government policy drafting with stakeholder consultation templates — NEC-ready output.',               'Draft policy document with consultation framework in 7 business days.',            4000,  10000, 7,  '7 business days',    1.3, 9),
  ('S-14.07', 'Offline-Capable PWA',                   'Emerging Technology',                'A', 'Progressive Web App designed for low/no internet environments across remote PNG communities.',         'Fully functional offline-capable application deployed within 14 business days.',    4000,  12000, 14, '14 business days',   1.2, 10)
) as s(service_code, name, category_name, class, description, client_promise, price_min, price_max, turnaround_days, turnaround_label, urgency_multiplier, sort_order)
join service_categories sc on sc.name = s.category_name;

-- ============================================================
-- SERVICE RULES — S-1.02 AI Invoice Generator
-- ============================================================
with svc as (select id from services where service_code = 'S-1.02')
insert into service_rules (service_id, rule_type, rule_key, label, field_type, field_options, is_required, sort_order)
select svc.id, r.rule_type, r.rule_key, r.label, r.field_type, r.field_options::jsonb, r.is_required, r.sort_order
from svc, (values
  ('required_input','businessName',  'Business / Trading Name',         'text',     null,                                                                        true,  1),
  ('required_input','tin',           'TIN Number',                      'text',     null,                                                                        true,  2),
  ('required_input','gstStatus',     'GST Registration Status',         'select',   '["GST Registered","Not GST Registered","Pending Registration"]',            true,  3),
  ('required_input','lineItems',     'Standard Line Items / Services',  'textarea',  null,                                                                       true,  4),
  ('required_input','paymentTerms',  'Standard Payment Terms',          'select',   '["7 days","14 days","30 days","50% upfront, 50% on delivery"]',             true,  5),
  ('required_input','bankName',      'Bank Name',                       'select',   '["BSP","Kina Bank","ANZ PNG","Westpac PNG"]',                               true,  6),
  ('required_input','accountName',   'Bank Account Name',               'text',     null,                                                                        true,  7),
  ('required_input','urgency',       'Urgency Level',                   'select',   '["Standard (3 business days)","Priority (+40% surcharge)"]',                true,  8),
  ('optional_upload','ipa_cert',     'IPA Certificate',                 'file',     null,                                                                        false, 9),
  ('optional_upload','sample_inv',   'Current Invoice Sample',          'file',     null,                                                                        false, 10),
  ('output',         null,           'Web-based invoice generator',     null,       null,                                                                        false, 1),
  ('output',         null,           'PDF export with GST calculation', null,       null,                                                                        false, 2),
  ('output',         null,           'Kina Bank / BSP reference formatting', null,  null,                                                                        false, 3),
  ('exclusion',      null,           'Accounting system integration',   null,       null,                                                                        false, 1),
  ('exclusion',      null,           'IRC lodgement',                   null,       null,                                                                        false, 2),
  ('assumption',     null,           'Client is GST registered or aware of status', null, null,                                                                  false, 1),
  ('assumption',     null,           'Bank details provided are current', null,     null,                                                                        false, 2)
) as r(rule_type, rule_key, label, field_type, field_options, is_required, sort_order);

-- ============================================================
-- SERVICE RULES — S-5.09 ISO Documentation Suite
-- ============================================================
with svc as (select id from services where service_code = 'S-5.09')
insert into service_rules (service_id, rule_type, rule_key, label, field_type, field_options, is_required, sort_order)
select svc.id, r.rule_type, r.rule_key, r.label, r.field_type, r.field_options::jsonb, r.is_required, r.sort_order
from svc, (values
  ('required_input','orgName',       'Organisation Name',               'text',     null,                                                                        true,  1),
  ('required_input','sector',        'Industry Sector',                 'select',   '["Government / Public Sector","Mining & Resources","Construction","ICT / Technology","Financial Services","Health","Education","Agriculture","Retail / Trade","Other"]', true, 2),
  ('required_input','staffCount',    'Number of Employees',             'number',   null,                                                                        true,  3),
  ('required_input','standards',     'ISO Standards Required',          'select',   '["ISO 9001 only","ISO 27001 only","ISO 45001 only","ISO 9001 + 27001","ISO 9001 + 45001","All three (9001 + 27001 + 45001)"]', true, 4),
  ('required_input','certScope',     'Scope of Certification',          'textarea', null,                                                                        true,  5),
  ('required_input','existingDocs',  'Existing Documentation Level',    'select',   '["None — starting from scratch","Some informal policies","Formal policies exist, no procedures","Partial ISO documentation"]', true, 6),
  ('required_input','urgency',       'Urgency',                         'select',   '["Standard (10 business days)","Priority (+30% surcharge)"]',               true,  7),
  ('optional_input','deadline',      'Target Completion Date',          'date',     null,                                                                        false, 8),
  ('optional_upload','existing_docs','Existing Policy Documents',       'file',     null,                                                                        false, 9),
  ('optional_upload','org_chart',    'Organisation Chart',              'file',     null,                                                                        false, 10),
  ('output',         null,           'Policy manual',                   null,       null,                                                                        false, 1),
  ('output',         null,           'Procedure documents',             null,       null,                                                                        false, 2),
  ('output',         null,           'Risk register (ISO 31000)',       null,       null,                                                                        false, 3),
  ('output',         null,           'Audit checklist',                 null,       null,                                                                        false, 4),
  ('output',         null,           'Implementation roadmap',          null,       null,                                                                        false, 5),
  ('exclusion',      null,           'Third-party certification audit fees', null,  null,                                                                        false, 1),
  ('exclusion',      null,           'Legal advice on legislative compliance', null, null,                                                                       false, 2),
  ('exclusion',      null,           'Physical site assessment',        null,       null,                                                                        false, 3),
  ('assumption',     null,           'Organisation committed to implementation', null, null,                                                                     false, 1),
  ('assumption',     null,           'Staff cooperation for procedure mapping', null, null,                                                                      false, 2),
  ('complexity_factor', null,        'Number of ISO standards required', null,      null,                                                                        false, 1),
  ('complexity_factor', null,        'Existing documentation baseline', null,       null,                                                                        false, 2)
) as r(rule_type, rule_key, label, field_type, field_options, is_required, sort_order);

-- ============================================================
-- SERVICE RULES — S-8.01 M365 Health Check
-- ============================================================
with svc as (select id from services where service_code = 'S-8.01')
insert into service_rules (service_id, rule_type, rule_key, label, field_type, field_options, is_required, sort_order)
select svc.id, r.rule_type, r.rule_key, r.label, r.field_type, r.field_options::jsonb, r.is_required, r.sort_order
from svc, (values
  ('required_input','tenantDomain',  'M365 Tenant Domain',              'text',     null,                                                                        true,  1),
  ('required_input','userCount',     'Licensed User Count',             'number',   null,                                                                        true,  2),
  ('required_input','m365Plan',      'Current M365 Plan',               'select',   '["M365 Business Basic","M365 Business Standard","M365 Business Premium","M365 E3","M365 E5","Not sure"]', true, 3),
  ('optional_input','knownIssues',   'Known Issues or Concerns',        'textarea', null,                                                                        false, 4),
  ('required_input','adminContact',  'IT Admin Contact Name',           'text',     null,                                                                        true,  5),
  ('required_input','adminEmail',    'IT Admin Email',                  'text',     null,                                                                        true,  6),
  ('required_input','dictRequirement','Is this for DICT CoC compliance?','select',  '["Yes — DICT Certificate of Compliance required","No — internal audit only","Not sure"]', true, 7),
  ('required_input','urgency',       'Urgency',                         'select',   '["Standard (5 business days)","Priority (+35% surcharge)"]',                true,  8),
  ('optional_upload','screenshots',  'M365 Admin Screenshots (optional)','file',    null,                                                                        false, 9),
  ('optional_upload','prev_audit',   'Previous Audit Report (if any)',  'file',     null,                                                                        false, 10),
  ('output',         null,           'Tenant health report',            null,       null,                                                                        false, 1),
  ('output',         null,           'Security findings register',      null,       null,                                                                        false, 2),
  ('output',         null,           'Remediation priority matrix',     null,       null,                                                                        false, 3),
  ('output',         null,           'DICT Digital Standards scorecard',null,       null,                                                                        false, 4),
  ('exclusion',      null,           'Implementation of remediation items', null,   null,                                                                        false, 1),
  ('exclusion',      null,           'Licence procurement',             null,       null,                                                                        false, 2),
  ('assumption',     null,           'Admin access will be granted for assessment period', null, null,                                                           false, 1),
  ('assumption',     null,           'All user counts are current',     null,       null,                                                                        false, 2)
) as r(rule_type, rule_key, label, field_type, field_options, is_required, sort_order);

-- ============================================================
-- SERVICE RULES — S-9.01 Governance-as-a-Service Retainer
-- ============================================================
with svc as (select id from services where service_code = 'S-9.01')
insert into service_rules (service_id, rule_type, rule_key, label, field_type, field_options, is_required, sort_order)
select svc.id, r.rule_type, r.rule_key, r.label, r.field_type, r.field_options::jsonb, r.is_required, r.sort_order
from svc, (values
  ('required_input','orgType',       'Organisation Type',               'select',   '["Government Department","State-Owned Enterprise","Provincial Government","NGO / Development Partner","Private Company","Church / Faith Organisation","Other"]', true, 1),
  ('required_input','challenges',    'Current Governance Challenges',   'textarea', null,                                                                        true,  2),
  ('required_input','obligations',   'Compliance Obligations',          'textarea', null,                                                                        true,  3),
  ('required_input','budget',        'Monthly Budget Band',             'select',   '["K5,000–K7,000/month","K7,000–K10,000/month","K10,000–K12,000/month","Above K12,000 — discuss scope"]', true, 4),
  ('required_input','cadence',       'Preferred Meeting Cadence',       'select',   '["Weekly (intensive)","Fortnightly","Monthly","Quarterly only"]',            true,  5),
  ('optional_input','startDate',     'Preferred Start Date',            'date',     null,                                                                        false, 6),
  ('optional_upload','org_mandate',  'Organisational Mandate',          'file',     null,                                                                        false, 7),
  ('optional_upload','compliance_status', 'Current Compliance Status', 'file',     null,                                                                        false, 8),
  ('output',         null,           'Monthly governance report',       null,       null,                                                                        false, 1),
  ('output',         null,           'Policy review and update',        null,       null,                                                                        false, 2),
  ('output',         null,           'Compliance calendar',             null,       null,                                                                        false, 3),
  ('output',         null,           'Quarterly advisory session',      null,       null,                                                                        false, 4),
  ('exclusion',      null,           'Legal representation',            null,       null,                                                                        false, 1),
  ('exclusion',      null,           'External audit fees',             null,       null,                                                                        false, 2),
  ('exclusion',      null,           'NEC cabinet submission fees',     null,       null,                                                                        false, 3),
  ('assumption',     null,           'Client designates internal point of contact', null, null,                                                                  false, 1),
  ('assumption',     null,           'Required documents are accessible', null,     null,                                                                        false, 2)
) as r(rule_type, rule_key, label, field_type, field_options, is_required, sort_order);

-- ============================================================
-- SERVICE RULES — S-2.01 Executive KPI Dashboard
-- ============================================================
with svc as (select id from services where service_code = 'S-2.01')
insert into service_rules (service_id, rule_type, rule_key, label, field_type, field_options, is_required, sort_order)
select svc.id, r.rule_type, r.rule_key, r.label, r.field_type, r.field_options::jsonb, r.is_required, r.sort_order
from svc, (values
  ('required_input','orgName',       'Organisation Name',               'text',     null,                                                                        true,  1),
  ('required_input','kpiCount',      'Number of KPIs Required',         'number',   null,                                                                        true,  2),
  ('required_input','dataSources',   'Data Sources',                    'textarea', null,                                                                        true,  3),
  ('required_input','reportingPeriod','Primary Reporting Period',       'select',   '["Daily","Weekly","Monthly","Quarterly","Annual"]',                          true,  4),
  ('required_input','userCount',     'Dashboard User Count',            'number',   null,                                                                        true,  5),
  ('required_input','realtime',      'Data Refresh Requirement',        'select',   '["Real-time (live connections)","Daily batch","Weekly batch","Manual refresh"]', true, 6),
  ('required_input','urgency',       'Urgency',                         'select',   '["Standard (7 business days)","Priority (+40% surcharge)"]',                true,  7),
  ('optional_upload','data_sample',  'Sample Data Export',              'file',     null,                                                                        false, 8),
  ('optional_upload','branding',     'Branding Guidelines',             'file',     null,                                                                        false, 9),
  ('output',         null,           'Live web-based dashboard',        null,       null,                                                                        false, 1),
  ('output',         null,           'Mobile-responsive design',        null,       null,                                                                        false, 2),
  ('output',         null,           'User access setup',               null,       null,                                                                        false, 3),
  ('output',         null,           'Training session',                null,       null,                                                                        false, 4),
  ('exclusion',      null,           'New data infrastructure setup',   null,       null,                                                                        false, 1),
  ('exclusion',      null,           'Raw data cleaning beyond 2 hours',null,       null,                                                                        false, 2),
  ('assumption',     null,           'Data sources are accessible and current', null, null,                                                                      false, 1),
  ('assumption',     null,           'Client provides sample data within 2 days', null, null,                                                                    false, 2)
) as r(rule_type, rule_key, label, field_type, field_options, is_required, sort_order);

-- Remaining 5 services get generic rules
-- S-8.04, S-3.03, S-9.02, S-1.05, S-14.07
with svc as (select id, service_code from services where service_code in ('S-8.04','S-3.03','S-9.02','S-1.05','S-14.07'))
insert into service_rules (service_id, rule_type, rule_key, label, field_type, is_required, sort_order)
select svc.id, r.rule_type, r.rule_key, r.label, r.field_type, r.is_required, r.sort_order
from svc cross join (values
  ('required_input','projectDescription','Project Description',         'textarea', true,  1),
  ('required_input','objectives',    'Key Objectives',                  'textarea', true,  2),
  ('required_input','deadline',      'Required By Date',                'date',     false, 3),
  ('required_input','urgency',       'Urgency Level',                   'select',   true,  4),
  ('optional_upload','supporting',   'Supporting Documents',            'file',     false, 5),
  ('output',         null,           'Structured deliverable package',  null,       false, 1),
  ('output',         null,           'User documentation',              null,       false, 2),
  ('exclusion',      null,           'Out-of-scope items (as discussed at intake)', null, false, 1),
  ('assumption',     null,           'Client provides full brief before build begins', null, false, 1)
) as r(rule_type, rule_key, label, field_type, is_required, sort_order);
