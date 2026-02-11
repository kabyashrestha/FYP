require("dotenv").config({ quiet: true });
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");

const setupPassport = () => {
  // Check if Google credentials exist
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.error("Google OAuth credentials missing in .env");
    console.error("Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to Backend/.env");
    return;
  }

  console.log("Google OAuth strategy registered");

  const callbackURL =
    process.env.GOOGLE_CALLBACK_URL ||
    "http://localhost:3001/auth/google/callback";

  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error("No email from Google"), null);

          // Find by Google ID first
          let user = await User.findOne({ googleId: profile.id });

          if (!user) {
            // Link to existing user by email (e.g. they registered with email then approved as vendor)
            user = await User.findOne({ email });
            if (user) {
              user.googleId = profile.id;
              user.avatar = profile.photos?.[0]?.value || user.avatar;
              if (!user.name) user.name = profile.displayName;
              await user.save();
            } else {
              // New user: create with default role "user"
              user = await User.create({
                googleId: profile.id,
                name: profile.displayName,
                email,
                avatar: profile.photos?.[0]?.value || "",
                role: "user",
              });
            }
          }

          return done(null, user);
        } catch (err) {
          return done(err, null);
        }
      }
    )
  );
};

module.exports = setupPassport;
