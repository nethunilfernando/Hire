import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ quiet: true });
const prisma = new PrismaClient();

const categories = [
  { name: 'Home Services', icon: '🏠', description: 'Repairs, maintenance and cleaning for your home', specialities: ['Plumbing', 'Electrical', 'Carpentry', 'Painting', 'Cleaning'] },
  { name: 'Tech & IT', icon: '💻', description: 'Websites, apps, design and technical support', specialities: ['Web Development', 'Mobile Apps', 'IT Support', 'Graphic Design'] },
  { name: 'Education', icon: '📚', description: 'Tutors and teachers for every subject', specialities: ['Maths Tutoring', 'Language Teaching', 'Music Lessons'] },
  { name: 'Events', icon: '🎉', description: 'Make your event memorable', specialities: ['Photography', 'Videography', 'Catering', 'DJ'] },
  { name: 'Transport & Moving', icon: '🚚', description: 'Moving house, deliveries and drivers', specialities: ['Movers', 'Delivery', 'Driver'] },
  { name: 'Personal Care', icon: '💇', description: 'Look and feel your best', specialities: ['Hairdressing', 'Makeup', 'Fitness Training'] },
  { name: 'Business', icon: '💼', description: 'Professional services for your business', specialities: ['Accounting', 'Writing', 'Translation', 'Marketing'] },
];

const slugify = (s: string) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const demoWorkers = [
  { name: 'Kasun Perera', email: 'kasun@hire.local', category: 'Home Services', specialities: ['Plumbing', 'Carpentry'], headline: 'Licensed plumber with 10 years of experience', bio: 'I fix leaks, install bathrooms and kitchens, and handle emergency call-outs. Clean, on time and fairly priced.', hourlyRate: 2500, years: 10, location: 'Colombo', skills: ['Pipe repair', 'Bathroom fitting', 'Water heaters'] },
  { name: 'Amali Silva', email: 'amali@hire.local', category: 'Tech & IT', specialities: ['Web Development', 'Mobile Apps'], headline: 'Full-stack developer: React, Node.js and mobile apps', bio: 'I build fast, modern websites and apps for small businesses and startups, from design to deployment.', hourlyRate: 4500, years: 6, location: 'Kandy', skills: ['React', 'Node.js', 'Flutter'] },
  { name: 'Ruwan Fernando', email: 'ruwan@hire.local', category: 'Events', specialities: ['Photography', 'Videography'], headline: 'Wedding and event photographer', bio: 'Natural, story-telling photos and short films for weddings, birthdays and corporate events.', fixedRateFrom: 25000, years: 8, location: 'Galle', skills: ['Weddings', 'Drone', 'Editing'] },
  { name: 'Dilini Jayasuriya', email: 'dilini@hire.local', category: 'Education', specialities: ['Maths Tutoring'], headline: 'Maths tutor for O/L and A/L students', bio: 'Patient, exam-focused maths lessons online or at home. My students regularly improve by two grades.', hourlyRate: 1500, years: 5, location: 'Colombo', skills: ['Algebra', 'Calculus', 'Exam prep'] },
  { name: 'Nuwan Bandara', email: 'nuwan@hire.local', category: 'Home Services', specialities: ['Electrical', 'Painting'], headline: 'Electrician: wiring, lighting and repairs', bio: 'Safe, certified electrical work for homes and offices. Rewiring, new sockets, lighting and fault finding.', hourlyRate: 2000, years: 12, location: 'Negombo', skills: ['Wiring', 'Lighting', 'Fault finding'] },
  { name: 'Sachini Wickramasinghe', email: 'sachini@hire.local', category: 'Business', specialities: ['Writing', 'Marketing'], headline: 'Copywriter and social media marketer', bio: 'I write website copy, blogs and ads that convert, and run social media campaigns for growing brands.', hourlyRate: 3000, years: 4, location: 'Remote', skills: ['Copywriting', 'SEO', 'Instagram'] },
];

async function main() {
  for (const c of categories) {
    const category = await prisma.category.upsert({
      where: { slug: slugify(c.name) },
      create: { name: c.name, slug: slugify(c.name), icon: c.icon, description: c.description },
      update: { icon: c.icon, description: c.description },
    });
    for (const name of c.specialities) {
      await prisma.speciality.upsert({
        where: { categoryId_name: { categoryId: category.id, name } },
        create: { name, categoryId: category.id },
        update: {},
      });
    }
  }
  console.log(`Seeded ${categories.length} categories`);

  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@hire.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin123!';
  await prisma.user.upsert({
    where: { email: adminEmail },
    create: { name: 'Admin', email: adminEmail, role: 'ADMIN', passwordHash: await bcrypt.hash(adminPassword, 10) },
    update: { role: 'ADMIN' },
  });
  console.log(`Admin account: ${adminEmail} / ${adminPassword}`);

  if (process.env.NODE_ENV === 'production') return;

  const demoHash = await bcrypt.hash('Password123!', 10);
  await prisma.user.upsert({
    where: { email: 'client@hire.local' },
    create: { name: 'Demo Client', email: 'client@hire.local', passwordHash: demoHash, location: 'Colombo' },
    update: {},
  });

  for (const w of demoWorkers) {
    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: slugify(w.category) },
      include: { specialities: true },
    });
    const user = await prisma.user.upsert({
      where: { email: w.email },
      create: { name: w.name, email: w.email, passwordHash: demoHash, location: w.location },
      update: {},
    });
    const fields = {
      headline: w.headline,
      bio: w.bio,
      categoryId: category.id,
      hourlyRate: w.hourlyRate ?? null,
      fixedRateFrom: w.fixedRateFrom ?? null,
      experienceYears: w.years,
      location: w.location,
      availability: 'Weekdays and Saturdays',
      skills: w.skills.join(','),
      isVerified: true,
      payoutsEnabled: true,
    };
    const profile = await prisma.workerProfile.upsert({
      where: { userId: user.id },
      create: { ...fields, userId: user.id },
      update: fields,
    });
    for (const name of w.specialities) {
      const speciality = category.specialities.find((s) => s.name === name)!;
      await prisma.workerSpeciality.upsert({
        where: { workerProfileId_specialityId: { workerProfileId: profile.id, specialityId: speciality.id } },
        create: { workerProfileId: profile.id, specialityId: speciality.id },
        update: {},
      });
    }
  }
  console.log(`Seeded demo client (client@hire.local) and ${demoWorkers.length} demo workers, password: Password123!`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
