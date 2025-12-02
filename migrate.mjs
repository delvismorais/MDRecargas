import { migrate } from 'drizzle-orm/mysql2/migrator';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config({ path: '.env.local' });

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL não está definido em .env.local');
  process.exit(1);
}

console.log('🔗 Conectando ao banco de dados...');
console.log(`📍 URL: ${DATABASE_URL.substring(0, 50)}...`);

async function runMigrations() {
  try {
    const connection = await mysql.createConnection(DATABASE_URL);
    const db = drizzle(connection);
    
    console.log('✅ Conectado ao banco de dados');
    console.log('🚀 Executando migrations...');
    
    await migrate(db, { migrationsFolder: './drizzle' });
    
    console.log('✅ Migrations executadas com sucesso!');
    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao executar migrations:');
    console.error(error.message);
    process.exit(1);
  }
}

runMigrations();
