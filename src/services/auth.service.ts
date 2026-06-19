import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users, type User } from "../db/schema.js";

const JWT_SECRET = () => process.env.JWT_SECRET ?? "dev-secret-change-in-production";
const SALT_ROUNDS = 10;

export type PublicUser = Pick<User, "id" | "name" | "email" | "credits">;

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<{ token: string; user: PublicUser }> {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing.length > 0) throw new Error("Este e-mail já está cadastrado.");

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash, credits: 1 })
    .returning({ id: users.id, name: users.name, email: users.email, credits: users.credits });

  if (!user) throw new Error("Erro ao criar usuário. Tente novamente.");

  const token = jwt.sign({ userId: user.id }, JWT_SECRET(), { expiresIn: "7d" });
  return { token, user };
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ token: string; user: PublicUser }> {
  const [row] = await db.select().from(users).where(eq(users.email, email));
  if (!row) throw new Error("E-mail ou senha incorretos.");

  const valid = await bcrypt.compare(password, row.passwordHash);
  if (!valid) throw new Error("E-mail ou senha incorretos.");

  const user: PublicUser = { id: row.id, name: row.name, email: row.email, credits: row.credits };
  const token = jwt.sign({ userId: user.id }, JWT_SECRET(), { expiresIn: "7d" });
  return { token, user };
}

export async function getUserById(id: number): Promise<PublicUser | null> {
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, credits: users.credits })
    .from(users)
    .where(eq(users.id, id));
  return row ?? null;
}

export function verifyToken(token: string): { userId: number } {
  return jwt.verify(token, JWT_SECRET()) as { userId: number };
}
