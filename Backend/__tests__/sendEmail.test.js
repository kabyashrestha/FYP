jest.mock("nodemailer", () => ({
  createTransport: jest.fn(),
}));

const nodemailer = require("nodemailer");
const sendMailMock = jest.fn().mockResolvedValue(undefined);

nodemailer.createTransport.mockReturnValue({ sendMail: sendMailMock });

const { sendEmail } = require("../utils/sendEmail");

describe("sendEmail", () => {
  const originalBrand = process.env.APP_BRAND;
  const originalEmailUser = process.env.EMAIL_USER;

  beforeEach(() => {
    sendMailMock.mockClear();
    process.env.APP_BRAND = "Lumina Test";
    process.env.EMAIL_USER = "notifications@example.com";
  });

  afterEach(() => {
    if (originalBrand === undefined) delete process.env.APP_BRAND;
    else process.env.APP_BRAND = originalBrand;
    if (originalEmailUser === undefined) delete process.env.EMAIL_USER;
    else process.env.EMAIL_USER = originalEmailUser;
  });

  it("uses nodemailer sendMail with brand, from address, to, subject, and html", async () => {
    await sendEmail("guest@venue.com", "Booking confirmed", "<p>Thanks</p>");

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    expect(sendMailMock).toHaveBeenCalledWith({
      from: `"Lumina Test" <notifications@example.com>`,
      to: "guest@venue.com",
      subject: "Booking confirmed",
      html: "<p>Thanks</p>",
    });
  });

  it("defaults APP_BRAND to Lumina when unset", async () => {
    delete process.env.APP_BRAND;

    await sendEmail("a@b.co", "S", "H");

    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        from: `"Lumina" <notifications@example.com>`,
      })
    );
  });

  it("propagates sendMail rejection", async () => {
    sendMailMock.mockRejectedValueOnce(new Error("SMTP failed"));

    expect(sendEmail("x@y.z", "S", "H")).rejects.toThrow("SMTP failed");
  });
});
