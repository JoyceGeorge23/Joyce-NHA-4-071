const dotenv = require("dotenv");
const mongoose = require("mongoose");
const dns = require("node:dns");

try {
  dns.setDefaultResultOrder("ipv4first");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {}

dotenv.config();

const User = require("../models/User");
const Student = require("../models/Student");
const Professor = require("../models/Professor");
const Advisor = require("../models/Advisor");

const DEFAULT_PASSWORD = "Test@123";

const ADMIN_DATA = {
  name: "Admin",
  email: "admin@morshed.com",
  universityId: "AD001",
  password: "Admin000@morshed",
  role: "admin",
};

const PROFESSORS = [
  { universityId: "PR001", name: "Dr. Ahmed Hassan", email: "ahmed.hassan@morshed.com" },
  { universityId: "PR002", name: "Dr. Sara Khalil", email: "sara.khalil@morshed.com" },
  { universityId: "PR003", name: "Dr. Omar Farouk", email: "omar.farouk@morshed.com" },
  { universityId: "PR004", name: "Dr. Layla Mahmoud", email: "layla.mahmoud@morshed.com" },
  { universityId: "PR005", name: "Dr. Youssef Ali", email: "youssef.ali@morshed.com" },
  { universityId: "PR006", name: "Dr. Nour Ibrahim", email: "nour.ibrahim@morshed.com" },
  { universityId: "PR007", name: "Dr. Karim Mansour", email: "karim.mansour@morshed.com" },
];

const ADVISORS = [
  { universityId: "ADVS001", name: "Prof. Mona Said", email: "mona.said@morshed.com" },
  { universityId: "ADVS002", name: "Prof. Tamer Nour", email: "tamer.nour@morshed.com" },
  { universityId: "ADVS003", name: "Prof. Hana Youssef", email: "hana.youssef@morshed.com" },
];

const STUDENTS = [
  { universityId: "STU001", name: "Mohamed Ali", email: "mohamed.ali@student.morshed.com", level: 3, GPA: 3.5 },
  { universityId: "STU002", name: "Fatma Hassan", email: "fatma.hassan@student.morshed.com", level: 2, GPA: 3.8 },
  { universityId: "STU003", name: "Omar Mahmoud", email: "omar.mahmoud@student.morshed.com", level: 1, GPA: 3.0 },
  { universityId: "STU004", name: "Yasmin Khalid", email: "yasmin.khalid@student.morshed.com", level: 4, GPA: 3.6 },
  { universityId: "STU005", name: "Ahmed Nabil", email: "ahmed.nabil@student.morshed.com", level: 2, GPA: 2.8 },
  { universityId: "STU006", name: "Salma Adel", email: "salma.adel@student.morshed.com", level: 3, GPA: 3.9 },
  { universityId: "STU007", name: "Khaled Mostafa", email: "khaled.mostafa@student.morshed.com", level: 1, GPA: 2.5 },
  { universityId: "STU008", name: "Nada Samir", email: "nada.samir@student.morshed.com", level: 2, GPA: 3.4 },
  { universityId: "STU009", name: "Hassan Ibrahim", email: "hassan.ibrahim@student.morshed.com", level: 3, GPA: 2.7 },
  { universityId: "STU010", name: "Mariam Ashraf", email: "mariam.ashraf@student.morshed.com", level: 1, GPA: 3.6 },
  { universityId: "STU011", name: "Tarek Fathy", email: "tarek.fathy@student.morshed.com", level: 2, GPA: 3.3 },
  { universityId: "STU012", name: "Huda Mansi", email: "huda.mansi@student.morshed.com", level: 4, GPA: 3.7 },
];

async function seedAllUsers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // 1. Seed Admin
    await User.deleteMany({ role: "admin" });
    const adminUser = await User.create(ADMIN_DATA);
    console.log(`✅ Admin created: ${adminUser.email} (${adminUser.universityId})`);

    // 2. Seed Professors
    for (const prof of PROFESSORS) {
      let user = await User.findOne({ universityId: prof.universityId });
      if (!user) {
        user = await User.create({
          universityId: prof.universityId,
          name: prof.name,
          email: prof.email,
          password: DEFAULT_PASSWORD,
          role: "professor",
        });
      }
      await Professor.findOneAndUpdate(
        { userId: user._id },
        { userId: user._id, title: "Professor" },
        { upsert: true }
      );
      console.log(`✅ Professor seeded: ${prof.name} (${prof.universityId})`);
    }

    // 3. Seed Advisors
    for (const adv of ADVISORS) {
      let user = await User.findOne({ universityId: adv.universityId });
      if (!user) {
        user = await User.create({
          universityId: adv.universityId,
          name: adv.name,
          email: adv.email,
          password: DEFAULT_PASSWORD,
          role: "advisor",
        });
      }
      await Advisor.findOneAndUpdate(
        { userId: user._id },
        { userId: user._id, title: "Academic Advisor" },
        { upsert: true }
      );
      console.log(`✅ Advisor seeded: ${adv.name} (${adv.universityId})`);
    }

    // 4. Seed Students
    for (const stu of STUDENTS) {
      let user = await User.findOne({ universityId: stu.universityId });
      if (!user) {
        user = await User.create({
          universityId: stu.universityId,
          name: stu.name,
          email: stu.email,
          password: DEFAULT_PASSWORD,
          role: "student",
        });
      }
      await Student.findOneAndUpdate(
        { userId: user._id },
        { userId: user._id, GPA: stu.GPA, level: stu.level },
        { upsert: true }
      );
      console.log(`✅ Student seeded: ${stu.name} (${stu.universityId})`);
    }

    console.log("\n==============================================");
    console.log("🎉 ALL USERS AND ROLES SEEDED SUCCESSFULLY!");
    console.log("==============================================\n");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedAllUsers();
