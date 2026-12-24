import { ref } from 'vue'

export type Lang = 'en' | 'de' | 'nl' | 'fr'

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'fr', label: 'Français' },
]

type Table = Record<string, string>

const en: Table = {
  'title.signin': 'Sign in',
  'title.bikekey': 'Bike key',
  'lead.account': 'Sign in with your VanMoof account to load your bikes and their keys, then flash firmware over Bluetooth.',
  'lead.manual': 'Enter your bike’s encryption key and slot to flash over Bluetooth without an account.',
  'field.email': 'E-mail',
  'field.password': 'Password',
  'field.key': 'Encryption key (32 hex characters)',
  'field.keyindex': 'Key index (slot)',
  'btn.signin': 'Sign in',
  'btn.signingin': 'Signing in…',
  'link.havekey': 'Only have the bike key?',
  'link.useaccount': 'Use your VanMoof account instead',
  'err.key': 'The key must be 32 hex characters (16 bytes).',
  'err.nobike': 'No bike selected.',
  'btn.continue': 'Continue',
  'banner.nobluetooth': 'This browser has no Web Bluetooth. Use Chrome, Edge or Opera on desktop or Android.',
  'banner.ios': 'On iPhone and iPad, Web Bluetooth works only in the Bluefy browser — open this page in',
  'step.bikes': 'Your bikes',
  'step.connect': 'Connect',
  'step.flash': 'Flash {name}',
  'auth.signedin': 'Signed in',
  'btn.signout': 'Sign out',
  'bikes.empty': 'No S3/X3 or S4/X4 bikes on this account.',
  'connect.lead': 'Wake {name} with a handlebar button and keep it nearby, then connect.',
  'btn.connect': 'Connect bike',
  'btn.connecting': 'Connecting…',
  'connect.hint': 'In the Bluetooth picker, choose the device named {name}.',
  'connect.connected': 'Connected · {name}',
  'btn.disconnect': 'Disconnect',
  'charger.checking': 'Checking the charger…',
  'charger.ok': 'On the charger — ready to flash.',
  'charger.wait': 'Plug the bike into its charger and keep it charging the whole time.',
  'firmware.drop': 'Drop firmware files here',
  'firmware.browse': 'or click to browse (.bin)',
  'file.sentas': '{kb} KB · sent as {name}',
  'status.uploading': 'Uploading… {sent} / {total} KB · {eta} left',
  'status.done': 'Upload finished. The bike installs it on its own — leave it powered and nearby.',
  'btn.flashing': 'Flashing…',
  'btn.flash': 'Flash bike',
  'done.short': 'Done. The bike installs it on its own.',
  'confirm.title': 'Flash {name}?',
  'confirm.body': 'This uploads {count} file(s) and the bike will try to install them. A wrong or truncated image can leave it needing service. There is no undo.',
  'confirm.type': 'Type UPDATE to continue.',
  'btn.cancel': 'Cancel',
  'btn.flashaction': 'Flash',
  'footer.local': 'Everything is processed locally — only your VanMoof sign-in leaves this device.',
  'part.main': 'Main controller',
  'part.motor': 'Motor',
  'part.shifter': 'E-shifter',
  'part.battery': 'Battery',
  'part.batteryBootloader': 'Battery bootloader',
  'part.ble': 'BLE chip',
}

const de: Table = {
  'title.signin': 'Anmelden',
  'title.bikekey': 'Fahrrad-Schlüssel',
  'lead.account': 'Melde dich mit deinem VanMoof-Konto an, um deine Räder und ihre Schlüssel zu laden und dann Firmware über Bluetooth zu flashen.',
  'lead.manual': 'Gib den Verschlüsselungsschlüssel und den Slot deines Rads ein, um ohne Konto über Bluetooth zu flashen.',
  'field.email': 'E-Mail',
  'field.password': 'Passwort',
  'field.key': 'Verschlüsselungsschlüssel (32 Hex-Zeichen)',
  'field.keyindex': 'Schlüssel-Index (Slot)',
  'btn.signin': 'Anmelden',
  'btn.signingin': 'Anmelden…',
  'link.havekey': 'Nur den Fahrrad-Schlüssel?',
  'link.useaccount': 'Stattdessen VanMoof-Konto verwenden',
  'err.key': 'Der Schlüssel muss 32 Hex-Zeichen (16 Byte) haben.',
  'err.nobike': 'Kein Rad ausgewählt.',
  'btn.continue': 'Weiter',
  'banner.nobluetooth': 'Dieser Browser hat kein Web Bluetooth. Nutze Chrome, Edge oder Opera auf Desktop oder Android.',
  'banner.ios': 'Auf iPhone und iPad funktioniert Web Bluetooth nur im Bluefy-Browser – öffne diese Seite in',
  'step.bikes': 'Deine Räder',
  'step.connect': 'Verbinden',
  'step.flash': '{name} flashen',
  'auth.signedin': 'Angemeldet',
  'btn.signout': 'Abmelden',
  'bikes.empty': 'Keine S3/X3- oder S4/X4-Räder in diesem Konto.',
  'connect.lead': 'Wecke {name} mit einer Lenkertaste und halte es in der Nähe, dann verbinde.',
  'btn.connect': 'Rad verbinden',
  'btn.connecting': 'Verbinde…',
  'connect.hint': 'Wähle im Bluetooth-Dialog das Gerät mit dem Namen {name}.',
  'connect.connected': 'Verbunden · {name}',
  'btn.disconnect': 'Trennen',
  'charger.checking': 'Ladegerät wird geprüft…',
  'charger.ok': 'Am Ladegerät – bereit zum Flashen.',
  'charger.wait': 'Schließe das Rad ans Ladegerät an und lass es die ganze Zeit laden.',
  'firmware.drop': 'Firmware-Dateien hier ablegen',
  'firmware.browse': 'oder klicken zum Auswählen (.bin)',
  'file.sentas': '{kb} KB · gesendet als {name}',
  'status.uploading': 'Lädt hoch… {sent} / {total} KB · {eta} verbleibend',
  'status.done': 'Upload abgeschlossen. Das Rad installiert sie selbst – lass es eingeschaltet und in der Nähe.',
  'btn.flashing': 'Flashe…',
  'btn.flash': 'Rad flashen',
  'done.short': 'Fertig. Das Rad installiert sie selbst.',
  'confirm.title': '{name} flashen?',
  'confirm.body': 'Dies lädt {count} Datei(en) hoch und das Rad versucht, sie zu installieren. Ein falsches oder unvollständiges Image kann einen Servicefall verursachen. Es gibt kein Zurück.',
  'confirm.type': 'Gib UPDATE ein, um fortzufahren.',
  'btn.cancel': 'Abbrechen',
  'btn.flashaction': 'Flashen',
  'footer.local': 'Alles wird lokal verarbeitet – nur deine VanMoof-Anmeldung verlässt dieses Gerät.',
  'part.main': 'Hauptsteuerung',
  'part.motor': 'Motor',
  'part.shifter': 'E-Schaltung',
  'part.battery': 'Akku',
  'part.batteryBootloader': 'Akku-Bootloader',
  'part.ble': 'BLE-Chip',
}

const nl: Table = {
  'title.signin': 'Inloggen',
  'title.bikekey': 'Fietssleutel',
  'lead.account': 'Log in met je VanMoof-account om je fietsen en hun sleutels te laden en daarna firmware via Bluetooth te flashen.',
  'lead.manual': 'Voer de encryptiesleutel en het slot van je fiets in om zonder account via Bluetooth te flashen.',
  'field.email': 'E-mail',
  'field.password': 'Wachtwoord',
  'field.key': 'Encryptiesleutel (32 hex-tekens)',
  'field.keyindex': 'Sleutelindex (slot)',
  'btn.signin': 'Inloggen',
  'btn.signingin': 'Inloggen…',
  'link.havekey': 'Heb je alleen de fietssleutel?',
  'link.useaccount': 'Gebruik in plaats daarvan je VanMoof-account',
  'err.key': 'De sleutel moet 32 hex-tekens (16 bytes) zijn.',
  'err.nobike': 'Geen fiets geselecteerd.',
  'btn.continue': 'Doorgaan',
  'banner.nobluetooth': 'Deze browser heeft geen Web Bluetooth. Gebruik Chrome, Edge of Opera op desktop of Android.',
  'banner.ios': 'Op iPhone en iPad werkt Web Bluetooth alleen in de Bluefy-browser – open deze pagina in',
  'step.bikes': 'Je fietsen',
  'step.connect': 'Verbinden',
  'step.flash': '{name} flashen',
  'auth.signedin': 'Ingelogd',
  'btn.signout': 'Uitloggen',
  'bikes.empty': 'Geen S3/X3- of S4/X4-fietsen op dit account.',
  'connect.lead': 'Wek {name} met een stuurknop en houd hem dichtbij, verbind dan.',
  'btn.connect': 'Fiets verbinden',
  'btn.connecting': 'Verbinden…',
  'connect.hint': 'Kies in de Bluetooth-kiezer het apparaat met de naam {name}.',
  'connect.connected': 'Verbonden · {name}',
  'btn.disconnect': 'Verbreken',
  'charger.checking': 'Lader controleren…',
  'charger.ok': 'Aan de lader – klaar om te flashen.',
  'charger.wait': 'Sluit de fiets aan op de lader en houd hem de hele tijd aan het laden.',
  'firmware.drop': 'Sleep firmwarebestanden hierheen',
  'firmware.browse': 'of klik om te bladeren (.bin)',
  'file.sentas': '{kb} KB · verzonden als {name}',
  'status.uploading': 'Uploaden… {sent} / {total} KB · {eta} resterend',
  'status.done': 'Upload voltooid. De fiets installeert het zelf – laat hem aan en dichtbij.',
  'btn.flashing': 'Flashen…',
  'btn.flash': 'Fiets flashen',
  'done.short': 'Klaar. De fiets installeert het zelf.',
  'confirm.title': '{name} flashen?',
  'confirm.body': 'Dit uploadt {count} bestand(en) en de fiets probeert ze te installeren. Een verkeerd of onvolledig image kan onderhoud vereisen. Er is geen ongedaan maken.',
  'confirm.type': 'Typ UPDATE om door te gaan.',
  'btn.cancel': 'Annuleren',
  'btn.flashaction': 'Flashen',
  'footer.local': 'Alles wordt lokaal verwerkt – alleen je VanMoof-login verlaat dit apparaat.',
  'part.main': 'Hoofdcontroller',
  'part.motor': 'Motor',
  'part.shifter': 'E-shifter',
  'part.battery': 'Accu',
  'part.batteryBootloader': 'Accu-bootloader',
  'part.ble': 'BLE-chip',
}

const fr: Table = {
  'title.signin': 'Connexion',
  'title.bikekey': 'Clé du vélo',
  'lead.account': 'Connectez-vous avec votre compte VanMoof pour charger vos vélos et leurs clés, puis flasher le micrologiciel via Bluetooth.',
  'lead.manual': 'Saisissez la clé de chiffrement et le slot de votre vélo pour flasher via Bluetooth sans compte.',
  'field.email': 'E-mail',
  'field.password': 'Mot de passe',
  'field.key': 'Clé de chiffrement (32 caractères hexadécimaux)',
  'field.keyindex': 'Index de clé (slot)',
  'btn.signin': 'Se connecter',
  'btn.signingin': 'Connexion…',
  'link.havekey': 'Vous n’avez que la clé du vélo ?',
  'link.useaccount': 'Utiliser plutôt votre compte VanMoof',
  'err.key': 'La clé doit comporter 32 caractères hexadécimaux (16 octets).',
  'err.nobike': 'Aucun vélo sélectionné.',
  'btn.continue': 'Continuer',
  'banner.nobluetooth': 'Ce navigateur n’a pas Web Bluetooth. Utilisez Chrome, Edge ou Opera sur ordinateur ou Android.',
  'banner.ios': 'Sur iPhone et iPad, le Web Bluetooth ne fonctionne que dans le navigateur Bluefy — ouvrez cette page dans',
  'step.bikes': 'Vos vélos',
  'step.connect': 'Connexion',
  'step.flash': 'Flasher {name}',
  'auth.signedin': 'Connecté',
  'btn.signout': 'Se déconnecter',
  'bikes.empty': 'Aucun vélo S3/X3 ou S4/X4 sur ce compte.',
  'connect.lead': 'Réveillez {name} avec un bouton du guidon et gardez-le à proximité, puis connectez.',
  'btn.connect': 'Connecter le vélo',
  'btn.connecting': 'Connexion…',
  'connect.hint': 'Dans le sélecteur Bluetooth, choisissez l’appareil nommé {name}.',
  'connect.connected': 'Connecté · {name}',
  'btn.disconnect': 'Déconnecter',
  'charger.checking': 'Vérification du chargeur…',
  'charger.ok': 'Sur le chargeur – prêt à flasher.',
  'charger.wait': 'Branchez le vélo sur son chargeur et laissez-le charger tout le temps.',
  'firmware.drop': 'Déposez les fichiers de micrologiciel ici',
  'firmware.browse': 'ou cliquez pour parcourir (.bin)',
  'file.sentas': '{kb} Ko · envoyé comme {name}',
  'status.uploading': 'Envoi… {sent} / {total} Ko · {eta} restant',
  'status.done': 'Envoi terminé. Le vélo l’installe tout seul – laissez-le allumé et à proximité.',
  'btn.flashing': 'Flashage…',
  'btn.flash': 'Flasher le vélo',
  'done.short': 'Terminé. Le vélo l’installe tout seul.',
  'confirm.title': 'Flasher {name} ?',
  'confirm.body': 'Ceci envoie {count} fichier(s) et le vélo tentera de les installer. Une image incorrecte ou tronquée peut nécessiter une réparation. Il n’y a pas d’annulation.',
  'confirm.type': 'Tapez UPDATE pour continuer.',
  'btn.cancel': 'Annuler',
  'btn.flashaction': 'Flasher',
  'footer.local': 'Tout est traité localement – seule votre connexion VanMoof quitte cet appareil.',
  'part.main': 'Contrôleur principal',
  'part.motor': 'Moteur',
  'part.shifter': 'Dérailleur électronique',
  'part.battery': 'Batterie',
  'part.batteryBootloader': 'Bootloader de batterie',
  'part.ble': 'Puce BLE',
}

const messages: Record<Lang, Table> = { en, de, nl, fr }

function initial(): Lang {
  try {
    const saved = localStorage.getItem('lang')
    if (saved && saved in messages) return saved as Lang
  } catch {
    // no storage (private mode) 
    // fallback to English
  }
  return 'en'
}

export const lang = ref<Lang>(initial())

export function setLang(next: Lang): void {
  lang.value = next
  try {
    localStorage.setItem('lang', next)
  } catch {
  }
}

export function t(key: string, params?: Record<string, string | number>): string {
  let value = messages[lang.value][key] ?? en[key] ?? key
  if (params) {
    for (const name of Object.keys(params)) {
      value = value.split('{' + name + '}').join(String(params[name]))
    }
  }
  return value
}
