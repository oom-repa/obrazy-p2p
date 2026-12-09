import { desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { isOperator } from "@/lib/demo-account";
import { artworks, loanRequests, loans, profiles } from "@/lib/schema";

// Administrace pro provozovatele: jen čtení, přehled celé platformy.
// Provozovatel je demo účet `provozovatel` nebo e-mail z env OPERATOR_EMAILS (lib/demo-account.ts).

/** Je přihlášený uživatel provozovatel? */
export function profileIsOperator(profile: { email: string }) {
  return isOperator(profile.email, process.env.OPERATOR_EMAILS);
}

const owner = alias(profiles, "owner");
const requester = alias(profiles, "requester");
const lender = alias(profiles, "lender");
const borrower = alias(profiles, "borrower");

export async function getAdminOverview() {
  const users = await db()
    .select({
      userId: profiles.userId,
      name: profiles.name,
      email: profiles.email,
      createdAt: profiles.createdAt,
      artworkCount: sql<number>`(SELECT count(*)::int FROM artworks a WHERE a.owner_id = ${profiles.userId})`,
      loanCount: sql<number>`(SELECT count(*)::int FROM loans l WHERE l.lender_id = ${profiles.userId} OR l.borrower_id = ${profiles.userId})`,
    })
    .from(profiles)
    .orderBy(desc(profiles.createdAt));
  const allArtworks = await db()
    .select({ id: artworks.id, title: artworks.title, city: artworks.city, status: artworks.status, ownerName: owner.name })
    .from(artworks)
    .leftJoin(owner, eq(owner.userId, artworks.ownerId))
    .orderBy(desc(artworks.createdAt));
  const requests = await db()
    .select({
      id: loanRequests.id,
      status: loanRequests.status,
      durationMonths: loanRequests.durationMonths,
      createdAt: loanRequests.createdAt,
      artworkTitle: artworks.title,
      requesterName: requester.name,
      ownerName: owner.name,
    })
    .from(loanRequests)
    .innerJoin(artworks, eq(artworks.id, loanRequests.artworkId))
    .leftJoin(owner, eq(owner.userId, artworks.ownerId))
    .leftJoin(requester, eq(requester.userId, loanRequests.requesterId))
    .orderBy(desc(loanRequests.createdAt));
  const allLoans = await db()
    .select({
      id: loans.id,
      status: loans.status,
      agreedAt: loans.agreedAt,
      durationMonths: loans.durationMonths,
      artworkTitle: artworks.title,
      lenderName: lender.name,
      borrowerName: borrower.name,
    })
    .from(loans)
    .innerJoin(artworks, eq(artworks.id, loans.artworkId))
    .leftJoin(lender, eq(lender.userId, loans.lenderId))
    .leftJoin(borrower, eq(borrower.userId, loans.borrowerId))
    .orderBy(desc(loans.createdAt));
  return { users, artworks: allArtworks, requests, loans: allLoans };
}
