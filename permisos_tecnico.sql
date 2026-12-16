-- Ejecutar en el SQL Editor de Supabase
-- Concede permisos de lectura/escritura a las tablas del módulo Técnico
-- para los roles autenticados (incluye Tecnico y Miscelaneo)

-- ==================== TABLAS DEL TALLER ====================

-- reparaciones
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reparaciones TO authenticated;
GRANT SELECT ON public.reparaciones TO anon;

-- estado_reparacion
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estado_reparacion TO authenticated;
GRANT SELECT ON public.estado_reparacion TO anon;

-- det_reparaciones
GRANT SELECT, INSERT, UPDATE, DELETE ON public.det_reparaciones TO authenticated;
GRANT SELECT ON public.det_reparaciones TO anon;

-- componentes (para listar repuestos y descontar stock)
GRANT SELECT, UPDATE ON public.componentes TO authenticated;
GRANT SELECT ON public.componentes TO anon;

-- cliente (opcional, si se usa en el futuro)
GRANT SELECT ON public.cliente TO authenticated;
GRANT SELECT ON public.cliente TO anon;

-- perfiles (para obtener nombre del técnico)
GRANT SELECT ON public.perfiles TO authenticated;
GRANT SELECT ON public.perfiles TO anon;

-- ==================== POLÍTICAS RLS ====================

-- Asegurar que RLS esté activado
ALTER TABLE public.reparaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estado_reparacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.det_reparaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.componentes ENABLE ROW LEVEL SECURITY;

-- Políticas de lectura para cualquier usuario autenticado
CREATE POLICY "leer_reparaciones" ON public.reparaciones
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "leer_estado_reparacion" ON public.estado_reparacion
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "leer_det_reparaciones" ON public.det_reparaciones
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "leer_componentes" ON public.componentes
  FOR SELECT TO authenticated
  USING (true);

-- Políticas de escritura para Técnico y Miscelaneo (usando mi_rol())
CREATE POLICY "tecnico_escribe_reparaciones" ON public.reparaciones
  FOR ALL TO authenticated
  USING (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  )
  WITH CHECK (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  );

CREATE POLICY "tecnico_escribe_estado_reparacion" ON public.estado_reparacion
  FOR ALL TO authenticated
  USING (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  )
  WITH CHECK (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  );

CREATE POLICY "tecnico_escribe_det_reparaciones" ON public.det_reparaciones
  FOR ALL TO authenticated
  USING (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  )
  WITH CHECK (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  );

CREATE POLICY "tecnico_actualiza_stock_componentes" ON public.componentes
  FOR UPDATE TO authenticated
  USING (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  )
  WITH CHECK (
    (SELECT mi_rol()) = ANY (ARRAY['Tecnico'::text, 'Miscelaneo'::text, 'Administrador'::text])
  );

-- Mensaje de confirmación
SELECT 'Permisos y políticas RLS del módulo Técnico aplicados correctamente.' AS resultado;
