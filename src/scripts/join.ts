export function initJoin() {
  const form = document.getElementById('rb-join') as HTMLFormElement | null;
  const email = document.getElementById('rb-email') as HTMLInputElement | null;
  const msg = document.getElementById('rb-join-msg');
  if (!form || !email || !msg) return;

  email.addEventListener('input', () => { email.removeAttribute('aria-invalid'); msg.textContent = ''; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!email.checkValidity()) {
      email.setAttribute('aria-invalid', 'true');
      msg.textContent = 'Enter a valid email, like you@domain.com.';
      email.focus();
      return;
    }
    // Hook the real signup call in here.
    msg.textContent = `You're in the loop. Watch ${email.value} for the first drop.`;
    form.reset();
  });
}
