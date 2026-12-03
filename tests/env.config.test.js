import { motivoSecretoInvalido, obtenerJwtSecret } from '../src/config/env.js';

describe('Configuración de seguridad - JWT_SECRET sin valor de respaldo', () => {
  const secretoOriginal = process.env.JWT_SECRET;
  afterEach(() => {
    process.env.JWT_SECRET = secretoOriginal;
  });

  it.each([
    [undefined, 'no está definido'],
    ['', 'no está definido'],
    ['corto', 'al menos 32 caracteres'],
    ['secreto_super_seguro_para_jwt_cambiar_en_produccion', 'valor de ejemplo'],
    ['secreto_default_secreto_default_secreto_default', 'valor de ejemplo'],
    ['REEMPLAZAR_POR_SECRETO_ALEATORIO_DE_64_CARACTERES', 'valor de ejemplo'],
  ])('rechaza el secreto %p', (secreto, motivoEsperado) => {
    expect(motivoSecretoInvalido(secreto)).toContain(motivoEsperado);
  });

  it('acepta un secreto aleatorio de 32 caracteres o más', () => {
    expect(motivoSecretoInvalido('9f3c1a7e5b2d4f6a8c0e1b3d5f7a9c2e4b6d')).toBeNull();
  });

  it('obtenerJwtSecret lanza un error si el secreto falta (no firma con un valor conocido)', () => {
    delete process.env.JWT_SECRET;
    expect(() => obtenerJwtSecret()).toThrow('Configuración insegura');
  });

  it('obtenerJwtSecret devuelve el secreto válido', () => {
    expect(obtenerJwtSecret()).toBe(secretoOriginal);
  });
});
