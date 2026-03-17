# in one window
npm run dev   # or your server command (listening on 3000) frontend && backend

# in another window
cloudflared tunnel run wa-assist-rohit

# in a third window
shopify app dev --tunnel-url=https://rohit.localdevelopment.online:443


<!-- Prisma Migrate -->
1. Create and Apply Migration

 # npx prisma migrate dev
Creates a new migration file based on schema changes

Applies the migration to your development database

Generates Prisma Client automatically

Use this for most development schema changes

2. Create Migration with Custom Name
 # npx prisma migrate dev --name add_whatsapp_integration
Same as above but with a descriptive migration name

Helps with organization and tracking changes

3. Reset Database (Fresh Start)

 # npx prisma migrate reset
Drops the database

Recreates it

Applies all migrations from scratch

Runs seed scripts if configured

Use when you need to completely reset your dev database

4. Generate Prisma Client Only

# npx prisma generate
Regenerates Prisma Client based on current schema

Use after manual schema changes without migrations

5. Push Schema Changes (Prototype Mode)

# npx prisma db push
Pushes schema changes directly to database

No migration files created

Use for rapid prototyping only, not recommended for tracked changes

Common Development Workflow

# 1. Edit your schema.prisma file
# 2. Create and apply migration
npx prisma migrate dev --name descriptive_name

# 3. If you need to see what changed
npx prisma migrate diff --from-empty --to-schema-datamodel schema.prisma

# 4. If migration fails and you need to reset
npx prisma migrate reset
Additional Useful Commands
Check Migration Status
bash
npx prisma migrate status



# (A) Login to get a partner token
curl --location --request POST 'https://partner.gupshup.io/partner/account/login' \
--header 'Accept: application/json' \
--header 'Content-Type: application/x-www-form-urlencoded' \
--data-urlencode 'email=admin@thetraveldelight.com' \
--data-urlencode 'password=Anindya@9415'
# Expect: {"token":"<JWT>"}   ← copy it



<!-- Send Message -->
curl --location 'https://partner.gupshup.io/partner/app/1c8a41bf-b05e-4d2d-bba5-2e0387f0a969/v3/message' \
--header 'accept: application/json' \
--header 'Authorization: sk_c4526ea98ecb4ebfaa11b8b729b918f5' \
--header 'Content-Type: application/json' \
--data '{
    "messaging_product": "whatsapp",
    "recipient_type": "individual",
    "to": "916386661601",
    "type": "template",
    "template": {
        "name": "marketingtest3",
        "language": {
            "code": "en_US"
        },
        "components": []
    }
}'


<!-- Create Template -->
curl --request POST \
     --url https://partner.gupshup.io/partner/app/1c8a41bf-b05e-4d2d-bba5-2e0387f0a969/templates \
     --header 'accept: application/json' \
     --header 'content-type: application/x-www-form-urlencoded' \
     --header 'token: sk_c4526ea98ecb4ebfaa11b8b729b918f5' \
     --data category=MARKETING \
     --data templateType=TEXT \
     --data elementName=marketingtest1 \
     --data vertical=TEXT \
     --data 'content=Thanks for ordering. Here'\''s a coupon code ENJOY10' \
     --data 'example=Thanks for ordering. Here'\''s a coupon code ENJOY10' \
     --data allowTemplateCategoryChange=true




     <!-- Send templated variable message -->
     curl --location 'https://partner.gupshup.io/partner/app/1c8a41bf-b05e-4d2d-bba5-2e0387f0a969/v3/message' \
--header 'accept: application/json' \
--header 'Authorization: sk_c4526ea98ecb4ebfaa11b8b729b918f5' \
--header 'Content-Type: application/json' \
--data '{
    "messaging_product": "whatsapp",
    "recipient_type": "individual",
    "to": "916386661601",
    "type": "template",
    "template": {
        "name": "marketingtest2",
        "language": {
            "code": "en_US"
        },
        "components": [
            {
                "type": "body",
                "parameters": [
                    {
                        "type": "text",
                        "text": "Maria"
                    },
                    {
                        "type": "text",
                        "text": "325%"
                    }
                ]
            }
        ]
    }
}'



