import { pgTable, serial, text, integer, timestamp, boolean, pgEnum, index } from "drizzle-orm/pg-core";

export const projectStatus = pgEnum("project_status", ["ongoing", "completed", "proposed"]);

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  client: text("client").notNull(),
  summary: text("summary").notNull(),
  scope: text("scope").notNull().default(""),
  year: integer("year"),
  status: projectStatus("status").notNull().default("proposed"),
  images: text("images").array().notNull().default([]),
  published: boolean("published").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const enquiries = pgTable("enquiries", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  company: text("company").notNull().default(""),
  message: text("message").notNull(),
  ip: text("ip").notNull().default(""),
  read: boolean("read").notNull().default(false),
  archived: boolean("archived").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("enquiries_ip_created_idx").on(t.ip, t.createdAt)]);

export type Project = typeof projects.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
