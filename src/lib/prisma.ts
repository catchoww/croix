import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// next dev recharge les modules à chaque modification : sans ça, chaque rechargement ouvre un pool de connexions
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
