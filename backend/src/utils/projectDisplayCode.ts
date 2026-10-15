import type { Prisma } from '@prisma/client';

type ProjectType = 'bilateral' | 'multilateral';

export function displayCodePrefix(type: ProjectType): string {
  return type === 'bilateral' ? 'BILL' : 'MULT';
}

export function parseDisplayCodeNumber(displayCode: string): number {
  const part = displayCode.split('-')[1];
  const n = parseInt(part ?? '0', 10);
  return Number.isNaN(n) ? 0 : n;
}

type DisplayCodeClient = {
  project: {
    findMany: (args: Prisma.ProjectFindManyArgs) => Promise<{ displayCode: string }[]>;
  };
};

export async function generateNextDisplayCode(
  type: ProjectType,
  client: DisplayCodeClient
): Promise<string> {
  const prefix = displayCodePrefix(type);
  const rows = await client.project.findMany({
    where: { type },
    select: { displayCode: true },
  });

  let maxNum = 0;
  for (const row of rows) {
    const n = parseDisplayCodeNumber(row.displayCode);
    if (n > maxNum) maxNum = n;
  }

  return `${prefix}-${maxNum + 1}`;
}
