import emailjs from "@emailjs/browser";
import { EMAIL } from "@/content/profile";

export interface Letter { name: string; email: string; message: string }
/** Send the contact form. Throws when it could not be delivered. */
export async function sendLetter({ name, email, message }: Letter) {
  await emailjs.send("service_5l54kff", "template_qw7shd8", { from_email: email, to_email: EMAIL, subject: "Portfolio inquiry from " + name, message: name + "\n\n" + message }, { publicKey: "yJzaHnW-3TbbFF3Hh" });
}
