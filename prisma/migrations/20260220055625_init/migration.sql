-- CreateTable
CREATE TABLE "Submission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "projectType" TEXT NOT NULL,
    "title" TEXT,
    "abstract" TEXT NOT NULL,
    "paperPdfPath" TEXT NOT NULL,
    "extractedText" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Evaluation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rubricType" TEXT NOT NULL,
    "totalScore" INTEGER NOT NULL,
    "overallComment" TEXT NOT NULL,
    "llmModel" TEXT NOT NULL,
    "rawResponse" TEXT,
    "scores" JSONB NOT NULL,
    "comments" JSONB NOT NULL,
    "submissionId" TEXT NOT NULL,
    CONSTRAINT "Evaluation_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
