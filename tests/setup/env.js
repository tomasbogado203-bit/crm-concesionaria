// Secreto exclusivo para pruebas: garantiza un entorno determinístico aunque no exista .env (por ejemplo en CI)
process.env.JWT_SECRET = 'test_jwt_9f3c1a7e5b2d4f6a8c0e1b3d5f7a9c2e4b6d8f0a';
process.env.NODE_ENV = 'test';
