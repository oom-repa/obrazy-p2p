import { boolean, date, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { ArtworkStatus, LoanStatus, RequestStatus, Technique, ValueBand } from "./artworks.ts";
import type { FeedbackKind, QuestionKey, SubjectType } from "./feedback.ts";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const artworks = pgTable("artworks", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull(),
  title: text("title").notNull(),
  author: text("author").notNull().default(""),
  widthCm: integer("width_cm").notNull(),
  heightCm: integer("height_cm").notNull(),
  technique: text("technique").$type<Technique>().notNull(),
  valueBand: text("value_band").$type<ValueBand>().notNull(),
  city: text("city").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").$type<ArtworkStatus>().notNull().default("available"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const artworkPhotos = pgTable("artwork_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  artworkId: uuid("artwork_id").notNull(),
  storageKey: text("storage_key").notNull(),
  position: integer("position").notNull().default(0),
});

export const loanRequests = pgTable("loan_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  artworkId: uuid("artwork_id").notNull(),
  requesterId: text("requester_id").notNull(),
  message: text("message").notNull().default(""),
  offeredArtworkId: uuid("offered_artwork_id"),
  durationMonths: integer("duration_months").notNull(),
  status: text("status").$type<RequestStatus>().notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const loans = pgTable("loans", {
  id: uuid("id").primaryKey().defaultRandom(),
  artworkId: uuid("artwork_id").notNull(),
  requestId: uuid("request_id"),
  lenderId: text("lender_id").notNull(),
  borrowerId: text("borrower_id").notNull(),
  exchangedArtworkId: uuid("exchanged_artwork_id"),
  durationMonths: integer("duration_months").notNull(),
  status: text("status").$type<LoanStatus>().notNull().default("agreed"),
  agreedAt: date("agreed_at").notNull(),
  handedOverAt: date("handed_over_at"),
  returnedAt: date("returned_at"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").$type<FeedbackKind>().notNull(),
  question: text("question").$type<QuestionKey>(),
  thumbsUp: boolean("thumbs_up"),
  subjectType: text("subject_type").$type<SubjectType>(),
  subjectId: uuid("subject_id"),
  message: text("message").notNull().default(""),
  who: text("who").notNull().default(""),
  ref: text("ref").notNull().default(""),
  pageUrl: text("page_url").notNull().default(""),
  appVersion: text("app_version").notNull().default(""),
  userId: text("user_id"),
  userEmail: text("user_email").notNull().default(""),
  userRole: text("user_role").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  viewport: text("viewport").notNull().default(""),
  lastError: text("last_error").notNull().default(""),
  githubIssueUrl: text("github_issue_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  loanId: uuid("loan_id").notNull(),
  fromUser: text("from_user").notNull(),
  toUser: text("to_user").notNull(),
  thumbsUp: boolean("thumbs_up").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
