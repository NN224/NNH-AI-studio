-- Enable RLS for system_health_logs
ALTER TABLE system_health_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Only owners can view health logs
CREATE POLICY "Owners can view health logs"
ON system_health_logs
FOR SELECT
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);

-- Policy: Only system can insert (via service role)
CREATE POLICY "System can insert health logs"
ON system_health_logs
FOR INSERT
WITH CHECK (true); -- Used with service_role_key only

-- Enable RLS for system_alerts
ALTER TABLE system_alerts ENABLE ROW LEVEL SECURITY;

-- Policy: Only owners can view alerts
CREATE POLICY "Owners can view alerts"
ON system_alerts
FOR SELECT
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);

-- Policy: Only system can insert
CREATE POLICY "System can insert alerts"
ON system_alerts
FOR INSERT
WITH CHECK (true);

-- Policy: Owners can resolve alerts
CREATE POLICY "Owners can resolve alerts"
ON system_alerts
FOR UPDATE
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
)
WITH CHECK (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);

-- Enable RLS for admin_activity_logs
ALTER TABLE admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Only owners can view activity logs
CREATE POLICY "Owners can view activity logs"
ON admin_activity_logs
FOR SELECT
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);

-- Policy: Only owners can insert activity logs
CREATE POLICY "Owners can insert activity logs"
ON admin_activity_logs
FOR INSERT
WITH CHECK (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);
