import { getSeedColumns } from "@/consts/column";
import { db } from "@/server/db";

async function main() {
  const columns = getSeedColumns();
  await db.column.createMany({
    data: columns,
  });
}
main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
