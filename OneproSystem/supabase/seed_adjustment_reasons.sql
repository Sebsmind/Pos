-- Seed data for stock adjustment reasons (CORREGIDO)
-- Table Structure: category, label, value (JSONB)

INSERT INTO global_vars (category, label, value) VALUES
('adjustment_reasons', 'Inventario Inicial', '{"type": "in", "code": "initial_inventory"}'),
('adjustment_reasons', 'Compra / Entrada', '{"type": "in", "code": "purchase_entry"}'),
('adjustment_reasons', 'Ajuste por Conteo (+)', '{"type": "in", "code": "count_adjustment_plus"}'),
('adjustment_reasons', 'Avería / Daño', '{"type": "out", "code": "damage_loss"}'),
('adjustment_reasons', 'Regalo / Marketing', '{"type": "out", "code": "gift_marketing"}'),
('adjustment_reasons', 'Ajuste por Conteo (-)', '{"type": "out", "code": "count_adjustment_minus"}');
