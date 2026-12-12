import React from 'react';
import { useNavigate } from 'react-router-dom';

const Section = ({ title, children }) => (
  <section className="card p-5">
    <h2 className="text-base font-bold mb-3" style={{ color: '#7B4F9B' }}>{title}</h2>
    <div className="text-sm leading-relaxed space-y-2" style={{ color: '#666' }}>{children}</div>
  </section>
);

export default function HelpPage() {
  const navigate = useNavigate();

  return (
    <div style={{ backgroundColor: '#F8F8F8', minHeight: '100vh' }}>
      <div className="navbar px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="btn-ghost text-sm">← Back</button>
          <h1 className="text-base font-bold" style={{ color: '#333' }}>Parent Portal Help & Guide</h1>
          <div style={{ width: 60 }} />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <div className="card p-5">
          <h2 className="text-lg font-bold mb-2" style={{ color: '#342840' }}>Welcome to the Parent Portal</h2>
          <p className="text-sm leading-relaxed" style={{ color: '#666' }}>
            Use the Parent Portal to follow your children's school information, homework, attendance,
            CBC learning progress, assessment reports and fee records.
          </p>
        </div>

        <Section title="1. Parent registration and linking">
          <p>
            You do not create a separate parent account yourself. The school records your contact
            details when it registers your child and links you to that student's record.
          </p>
          <p>
            Make sure the school has captured the correct phone number or email address that you
            intend to use when signing in. If your child or school is missing, contact the school
            and ask it to check the parent contact details and parent–student link.
          </p>
        </Section>

        <Section title="2. Sign in using an OTP">
          <ol className="list-decimal pl-5 space-y-2">
            <li>Open the Parent Portal and enter the phone number or email address registered with the school.</li>
            <li>Request your one-time password (OTP).</li>
            <li>Enter the OTP sent to your registered contact to verify your identity.</li>
            <li>If your account is linked to more than one school, select the school you want to view and continue.</li>
          </ol>
          <p>The OTP verifies your login. It does not create a new parent account or replace the school's student-parent registration.</p>
        </Section>

        <Section title="3. Termly subscription and M-Pesa payment">
          <p>
            After login, the system checks the subscription for the school and the children linked
            to you. If the required termly subscription has not been paid, the Parent Portal features
            remain locked and the payment screen is displayed.
          </p>
          <p>
            The payment screen shows the linked children, the school and the amount due for that
            school's termly subscription. If you have children in more than one school, pay for each
            school whose subscription is shown as unpaid.
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>Enter the M-Pesa phone number that should receive the payment request, if it is different from your registered number.</li>
            <li>Tap <b>Pay via M-Pesa</b> for the relevant school.</li>
            <li>Wait for the STK Push on your phone and enter your M-Pesa PIN to authorise the payment.</li>
            <li>The portal checks the payment result and refreshes your subscription access.</li>
          </ol>
          <p>
            Access is unlocked after the required subscription payment is confirmed. A payment
            request being sent is not the same as a successful payment. If you have paid but access
            remains locked, allow the payment status to update and contact the school or support
            with the payment confirmation.
          </p>
          <p>One subscription entitlement covers the Parent Portal features; there are no separate payments for individual features.</p>
        </Section>

        <Section title="4. Your children's dashboard">
          <p>Once subscription access is active, the dashboard displays the children linked to the selected school.</p>
          <ul className="list-disc pl-5 space-y-2">
            <li><b>Child details:</b> the student's name and class.</li>
            <li><b>Last attendance:</b> the latest recorded attendance status and date.</li>
            <li><b>Last fee payment:</b> the latest payment amount and date available in the school records.</li>
            <li><b>Homework:</b> view homework published for the child.</li>
            <li><b>CBC learning progress:</b> view published learning-area progress for the selected term.</li>
            <li><b>Attendance history:</b> open the attendance history and load older records where available.</li>
          </ul>
          <p>Information appears when the school has entered or published the relevant records.</p>
        </Section>

        <Section title="5. Academic reports and fee statements">
          <p>
            Use the Term and Year selectors on the dashboard to choose the reporting period.
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><b>Academic report:</b> download the child's report for the selected term and year when the school's subscription access is active and a report is available.</li>
            <li><b>Fee statement:</b> download the child's fee statement for the selected term and year.</li>
          </ul>
          <p>If a report or statement is unavailable, check that the school has published or entered the relevant information.</p>
        </Section>

        <Section title="6. Common questions">
          <p><b>I cannot find my child.</b><br />Ask the school to confirm that your phone number or email address is correctly recorded on the student's record and that the parent–student relationship has been created.</p>
          <p><b>I did not receive an OTP.</b><br />Check that you entered the same contact details held by the school. Confirm that your phone or email service is available, then request another code.</p>
          <p><b>I have paid but the portal is still locked.</b><br />Check the M-Pesa result and allow the system to refresh the subscription status. If it remains locked, contact the school or support and provide the M-Pesa confirmation.</p>
          <p><b>Some information is missing.</b><br />The school may not yet have entered or published that attendance, homework, assessment or fee information. Contact the school to confirm.</p>
        </Section>

        <div className="card p-5">
          <h2 className="text-base font-bold mb-2" style={{ color: '#7B4F9B' }}>Need more help?</h2>
          <p className="text-sm leading-relaxed" style={{ color: '#666' }}>
            Contact your child's school first for parent-linking, student records, attendance,
            homework, assessment and fee-record questions. For a payment that has not updated,
            keep your M-Pesa confirmation message so the transaction can be checked.
          </p>
        </div>
      </div>
    </div>
  );
}
