# Notificări Altitudine

Clopoțelul citește istoricul închirierilor cu drepturile contului curent. Administratorii văd solicitările noi, anulările clienților și retururile întârziate. Clienții văd propriile schimbări de stare și întârzieri. Lista folosește ultimele 30 de evenimente și cel mult 10 întârzieri. Starea de citire se păstrează în browser separat pentru fiecare cont. Lista se actualizează la navigare, la deschidere, la revenirea în filă și la 30 de secunde cât timp pagina este vizibilă. Contorul de pe butonul de administrare reprezintă numărul total de cereri în așteptare, indiferent dacă au fost citite.

## E-mail opțional

1. Alege planul gratuit [Resend](https://resend.com/pricing), verifică un domeniu de expediere pe care îl controlezi și creează o cheie cu permisiunea de trimitere. Verifică limitele planului înainte de folosire. Nu este necesară activarea unui abonament plătit.
2. Pentru mesajele către clienți, rulează o singură dată [005_notification_email.sql](../../supabase/migrations/005_notification_email.sql) în SQL Editor după migrările 001–004. Funcția permite administratorului care a schimbat starea să obțină adresa confirmată a clientului respectivei închirieri.
3. Completează în .env.local variabilele de mai jos și repornește serverul. Nu publica cheia pe GitHub. În producție folosește adresa HTTPS a aplicației.

```dotenv
RESEND_API_KEY=
RENTAL_MAIL_FROM=
RENTAL_ADMIN_EMAIL=
APP_URL=http://localhost:3000
```

RENTAL_MAIL_FROM este adresa expeditorului de pe domeniul verificat. RENTAL_ADMIN_EMAIL este adresa care primește cererile noi și anulările clienților. Clientul primește un mesaj când administratorul confirmă, respinge, anulează, predă sau înregistrează returul. Trimiterea pornește din aplicație după salvarea operației. Nu există coadă de retrimitere. Eșecurile apar în jurnalul serverului și nu anulează rezervarea. Modificările directe în SQL nu trimit e-mailuri. Pentru dezactivare elimină RESEND_API_KEY și repornește aplicația.