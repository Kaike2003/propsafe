import "reflect-metadata";
import { StField } from "./decorators/stfield/stfield.decorators";
import { validateDecorators } from "./core/validate";

class User {
  @(StField().lowercase())
  username!: string;
}

new User();

const u = new User();
u.username = "aaa@outlook.com";

validateDecorators(u)
  .then((r) => console.log(r))
  .catch(console.error);
