/*
  Warnings:

  - You are about to drop the column `hackerrank` on the `Profile` table. All the data in the column will be lost.
  - You are about to drop the column `hackerrankSolved` on the `Profile` table. All the data in the column will be lost.
  - You are about to drop the column `interviewbit` on the `Profile` table. All the data in the column will be lost.
  - You are about to drop the column `interviewbitSolved` on the `Profile` table. All the data in the column will be lost.
  - You are about to drop the `ContestParticipation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `IntegrationProfile` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProblemSolve` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Skill` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `UserSkill` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ContestParticipation" DROP CONSTRAINT "ContestParticipation_userId_fkey";

-- DropForeignKey
ALTER TABLE "IntegrationProfile" DROP CONSTRAINT "IntegrationProfile_userId_fkey";

-- DropForeignKey
ALTER TABLE "ProblemSolve" DROP CONSTRAINT "ProblemSolve_userId_fkey";

-- DropForeignKey
ALTER TABLE "UserSkill" DROP CONSTRAINT "UserSkill_skillId_fkey";

-- DropForeignKey
ALTER TABLE "UserSkill" DROP CONSTRAINT "UserSkill_userId_fkey";

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "achievementPlatform" TEXT,
ADD COLUMN     "achievementTitle" TEXT,
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "Profile" DROP COLUMN "hackerrank",
DROP COLUMN "hackerrankSolved",
DROP COLUMN "interviewbit",
DROP COLUMN "interviewbitSolved",
ADD COLUMN     "atcoderSolved" INTEGER,
ADD COLUMN     "coderbyte" TEXT,
ADD COLUMN     "coderbyteSolved" INTEGER,
ADD COLUMN     "hackerearthSolved" INTEGER,
ADD COLUMN     "website" TEXT;

-- DropTable
DROP TABLE "ContestParticipation";

-- DropTable
DROP TABLE "IntegrationProfile";

-- DropTable
DROP TABLE "ProblemSolve";

-- DropTable
DROP TABLE "Skill";

-- DropTable
DROP TABLE "UserSkill";

-- DropEnum
DROP TYPE "Platform";

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "actorId" TEXT,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformStat" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platformName" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "problemsSolved" INTEGER NOT NULL DEFAULT 0,
    "currentRating" INTEGER,
    "lastUpdatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformStat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Problem" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "rating" INTEGER,
    "topics" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Problem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformStat_userId_platformName_key" ON "PlatformStat"("userId", "platformName");

-- CreateIndex
CREATE UNIQUE INDEX "Problem_platform_externalId_key" ON "Problem"("platform", "externalId");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformStat" ADD CONSTRAINT "PlatformStat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
