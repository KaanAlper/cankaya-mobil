# Çankaya Öğrenci (mobil)

Çankaya Üniversitesi öğrenci portalının (vueapp.cankaya.edu.tr) Android uygulaması. NativeScript 9 + nativescript-vue 3 + TypeScript.

## Özellikler
- **Bugün**: şimdiki/sıradaki ders, yaklaşan sınav, yemekhane menüsü (örnek veri), akademik takvim, duyurular
- **Program**: 09:20–17:20 zaman çizelgesi (çakışan dersler yan yana), sınav takvimi
- **Notlar**: bu dönem (sınav kalemleri, devamsızlık, istatistik), transkript, müfredat
- **Posta**: IMAP/SMTP (student.cankaya.edu.tr), klasörler, yıldızlı, okuma, yanıt/ilet, taslak
- **Diğer**: kampüs haritası (MapLibre + OpenStreetMap; bina, derslik, hoca araması ve hocanın haftalık programı), ayarlar (tema, vurgu rengi, biyometrik giriş, bildirimler)

## Giriş
Uygulamanın kendi giriş ekranı okulun Keycloak'una (realm `sql`) Authorization Code + PKCE ile bağlanır.
**Geçici:** Bilgi İşlem mobil client tanımlayana kadar web portalının public client'ı `sql-spa` kullanılıyor (`app/lib/auth.ts`).
Her açılışta şifre istenir; tek istisna biyometrik giriş.

## Derleme
```bash
npm install
ns run android                 # geliştirme
ns build android --release --key-store-path <jks> --key-store-password <…> --key-store-alias cankaya --key-store-alias-password <…>
```
compile/targetSdk 37 (Google Play: Ağustos 2026'dan beri en az 36). Release her mimari için ayrı APK + universal APK üretir.

## Veri
- `app/data/campus.json`: `tools/build_campus.py` ile OSM'den (© OpenStreetMap katkıcıları, ODbL)
- `app/data/staff.json`: `tools/build_staff.py` ile bölüm sitelerinin herkese açık "Bölüm Elemanları" sayfalarından
- Fontlar: Onest (SIL OFL 1.1), Lucide ikonları (ISC) — `app/fonts/LICENSES.md`

## Derslik programları (aylık otomatik derleme)
Okulun sitesinde derslik bazlı program yok; `tools/build_rooms.py` hocaların herkese açık
HaftaProgram sayfalarını okuyup dersleri dersliğe göre birleştirir ve `rooms.json` yazar
(yalnız Python 3 standart kütüphanesi). Uygulamada paketlenmiş bir kopya (`app/data/rooms.json`) vardır;
`app/lib/rooms.ts` içindeki `ROOMS_URL` doldurulursa uygulama haftada en çok bir kez yenisini indirir.

Okulun git sunucusunda ayda bir çalıştırma örnekleri:

**GitLab CI** (CI/CD > Schedules: `0 3 1 * *`):
```yaml
rooms:
  image: python:3.12-slim
  rules: [{ if: '$CI_PIPELINE_SOURCE == "schedule"' }]
  script: [python3 tools/build_rooms.py public/rooms.json]
  artifacts: { paths: [public/rooms.json] }
```
**Gitea / Forgejo Actions** (`.gitea/workflows/rooms.yml`):
```yaml
on: { schedule: [{ cron: '0 3 1 * *' }] }
jobs:
  rooms:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: python3 tools/build_rooms.py public/rooms.json
```
**Sıradan sunucu** (crontab): `0 3 1 * * cd /srv/cankaya-mobil && python3 tools/build_rooms.py /var/www/rooms.json`

Çıktı herkese açık bir adrese konur ve `ROOMS_URL` o adrese ayarlanır. Programı sitede olmayan hocaların
dersleri eksik kalır; uygulama bunu ve derleme tarihini ekranda belirtir.
