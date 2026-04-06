import { AppDataSource } from "./data-source";
import { FormDefinition } from "./entities/FormDefinition";

async function check() {
  await AppDataSource.initialize();
  const formRepo = AppDataSource.getRepository(FormDefinition);
  const forms = await formRepo.find();
  console.log("Forms in DB:");
  console.log(JSON.stringify(forms.map(f => ({ id: f.id, shareSlug: f.shareSlug, title: f.title })), null, 2));
  await AppDataSource.destroy();
}

check().catch(console.error);
