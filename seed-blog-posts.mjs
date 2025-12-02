import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

const posts = [
  {
    title: "Guia Completo: Como Ganhar Diamantes Grátis no Free Fire",
    slug: "guia-diamantes-gratis-free-fire",
    content: `Free Fire é um dos jogos mais populares do momento, e os diamantes são a moeda premium que permite desbloquear skins exclusivas, armas especiais e muito mais. Neste guia, vamos te mostrar as melhores formas de ganhar diamantes grátis sem gastar dinheiro real.

## 1. Missões Diárias
As missões diárias são uma excelente fonte de diamantes. Você pode ganhar até 50 diamantes por dia completando tarefas simples como:
- Jogar 3 partidas
- Matar 5 inimigos
- Abrir 10 baús

## 2. Eventos Especiais
Free Fire está sempre lançando eventos especiais que oferecem recompensas incríveis. Fique atento aos eventos de:
- Aniversário do jogo
- Festas temáticas
- Colaborações com influenciadores

## 3. Torneios e Competições
Participar de torneios pode ser muito lucrativo. Se você for bom o suficiente, pode ganhar diamantes reais como prêmio.

## 4. Código de Resgate
Desenvolvedores frequentemente liberam códigos de resgate que podem ser trocados por diamantes. Siga as redes sociais oficiais para não perder nenhum código.

Lembre-se: o mais importante é se divertir enquanto joga!`,
    excerpt: "Descubra as melhores formas de ganhar diamantes grátis no Free Fire sem gastar dinheiro real.",
    imageUrl: "https://images.unsplash.com/photo-1538481143235-b716cc223b67?w=800&h=400&fit=crop",
    category: "Guias",
    author: "Morásio Digital",
    isPublished: 1,
  },
  {
    title: "Top 5 Melhores Armas do Free Fire em 2025",
    slug: "melhores-armas-free-fire-2025",
    content: `A escolha da arma certa pode fazer toda a diferença em uma partida de Free Fire. Vamos analisar as 5 melhores armas do jogo em 2025 e quando usá-las.

## 1. AK47
A AK47 continua sendo a rainha das armas de assalto. Com dano alto e velocidade de disparo equilibrada, é perfeita para combates médios.

## 2. M1887
Essa shotgun é devastadora em combates próximos. Um tiro bem colocado pode eliminar o inimigo instantaneamente.

## 3. AWM
Para os fãs de sniper, a AWM é a melhor escolha. Com dano absurdo, é capaz de eliminar qualquer inimigo com um tiro.

## 4. UMP45
Essa SMG é excelente para combates rápidos e em espaços fechados. Sua cadência de tiro é impressionante.

## 5. SKS
Um rifle semi-automático que oferece um bom equilíbrio entre dano e precisão. Ótimo para médias distâncias.

## Dicas Extras
- Sempre carregue duas armas complementares
- Adapte suas armas ao mapa e ao seu estilo de jogo
- Pratique o controle de recuo de cada arma

Qual é sua arma favorita? Deixe nos comentários!`,
    excerpt: "Conheça as 5 melhores armas do Free Fire em 2025 e aprenda quando usá-las.",
    imageUrl: "https://images.unsplash.com/photo-1552820728-8ac41f1ce891?w=800&h=400&fit=crop",
    category: "Estratégia",
    author: "Morásio Digital",
    isPublished: 1,
  },
];

try {
  for (const post of posts) {
    await connection.execute(
      `INSERT INTO blogPosts (title, slug, content, excerpt, imageUrl, category, author, isPublished, viewCount) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [post.title, post.slug, post.content, post.excerpt, post.imageUrl, post.category, post.author, post.isPublished, 0]
    );
  }
  console.log("✅ Posts de blog criados com sucesso!");
} catch (error) {
  if (error.code === 'ER_DUP_ENTRY') {
    console.log("⚠️  Posts já existem no banco de dados");
  } else {
    console.error("❌ Erro ao criar posts:", error);
  }
}

await connection.end();
