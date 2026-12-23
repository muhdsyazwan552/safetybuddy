<?php

namespace Tests\Feature;

use App\Mail\TemplateMail;
use Tests\TestCase;

/** Every system email template renders with the data its sender passes, in the standard layout. */
class SystemEmailTemplatesTest extends TestCase
{
    private const URL = 'https://app.example';

    public static function templates(): array
    {
        $u = self::URL;
        $staff = ['name' => 'Ahmad', 'email' => 'ahmad@example.com', 'password' => '0123456789', 'roleName' => null, 'companyName' => 'Mega Build', 'loginUrl' => "$u/login"];

        return [
            'staff tier 1' => ['welcome-staff', $staff + ['roleId' => 3], ['1st Tier', 'Manager', '0123456789']],
            'staff tier 2' => ['welcome-staff', $staff + ['roleId' => 4], ['2nd Tier', 'Supervisor']],
            'staff tier 3' => ['welcome-staff', $staff + ['roleId' => 7], ['3rd Tier', 'Inspector']],
            'contractor' => ['welcome-contractor', ['contractorName' => 'Jaya Scaffold', 'contractorCode' => 'EXE-1', 'contractorEmail' => 'jaya@example.com',
                'contractorContact' => '012', 'mainCompanyName' => 'Mega Build', 'mainCompanyContact' => null,
                'leaderUrl' => "$u/subcon/T/leader/K", 'staffUrl' => "$u/subcon/T/staff"], ['Registered under', "$u/subcon/T/leader/K", "$u/subcon/T/staff"]],
            'company admin' => ['welcome-company-admin', ['name' => 'Siti', 'companyName' => 'Mega Build', 'trialDays' => 1, 'loginUrl' => "$u/login", 'plansUrl' => "$u/plans"],
                ['Buy a plan', 'activation code', 'Register as a Training Provider', '1-day free trial']],
            'under provider' => ['welcome-under-provider', ['name' => 'Rahman', 'companyName' => 'RI Eng', 'providerName' => 'SafeTrain', 'providerContact' => '012',
                'providerEmail' => 'st@example.com', 'loginUrl' => "$u/login"], ['Training with SafeTrain', 'Get your activation code']],
            'training provider' => ['welcome-training-provider', ['name' => 'Lim', 'email' => 'lim@example.com', 'companyName' => 'SafeTrain', 'registrationNo' => '2023',
                'validUntil' => '13 Dec 2027', 'referenceCode' => 'STA7K2', 'registerUrl' => "$u/register-view?provider=x", 'dashboardUrl' => "$u/dashboard"], ['STA7K2', '13 Dec 2027']],
            'verify email' => ['verify-email', ['name' => 'Siti', 'companyName' => 'Mega Build', 'verifyUrl' => "$u/verify-email/1/abc", 'expiresMinutes' => 60],
                ["$u/verify-email/1/abc", '60 minutes']],
            'order placed' => ['order-placed', ['name' => 'Siti', 'orderNo' => 'SBP-1', 'item' => 'Pro (1 year)', 'quantity' => null, 'amount' => 'RM 2,400.00',
                'orderedAt' => '14 Dec 2026', 'orderUrl' => "$u/plans"], ['SBP-1', 'RM 2,400.00', '016-8865619']],
            'expiring' => ['subscription-expiring', ['name' => 'Siti', 'companyName' => 'Mega Build', 'packageName' => 'Pro', 'endDate' => '21 Dec 2026',
                'daysLeft' => 7, 'renewUrl' => "$u/plans"], ['expires in 7 days', '21 Dec 2026']],
            'expiring tomorrow' => ['subscription-expiring', ['name' => 'Siti', 'companyName' => 'Mega Build', 'packageName' => 'Pro', 'endDate' => '15 Dec 2026',
                'daysLeft' => 1, 'renewUrl' => "$u/plans"], ['expires tomorrow', '1 day']],
            'expired' => ['subscription-expired', ['name' => 'Siti', 'companyName' => 'Mega Build', 'packageName' => 'Pro', 'endDate' => '13 Dec 2026', 'renewUrl' => "$u/plans"],
                ['has expired', 'not deleted']],
            'trial ending' => ['trial-ending', ['name' => 'Siti', 'companyName' => 'Mega Build', 'endDate' => '16 Dec 2026', 'endsToday' => true, 'plansUrl' => "$u/plans",
                'usage' => ['Projects created' => '2']], ['ends today', 'Projects created']],
            'password changed' => ['password-changed', ['name' => 'Ahmad', 'email' => 'ahmad@example.com', 'changedAt' => '14 Dec 2026', 'method' => 'Changed in Settings',
                'device' => 'Chrome on Windows', 'forgotUrl' => "$u/forgot-password"], ['Chrome on Windows', 'Reset my password']],
            'application received' => ['provider-application-received', ['name' => 'Lim', 'companyName' => 'SafeTrain', 'registrationNo' => '2023', 'ownerName' => 'Lim',
                'submittedAt' => '14 Dec 2026', 'statusUrl' => "$u/plans"], ['Being verified', '3 to 4 working days']],
            'new trainee' => ['provider-new-trainee', ['name' => 'Lim', 'providerName' => 'SafeTrain', 'traineeName' => 'RI Eng', 'traineeCode' => 'C-1', 'contactName' => 'Rahman',
                'traineeEmail' => 'ri@example.com', 'traineePhone' => null, 'joinedVia' => 'Your reference code', 'joinedAt' => '14 Dec 2026', 'traineeUrl' => "$u/training-provider/trainees/2"],
                ['RI Eng', 'Your reference code']],
            'code redeemed' => ['provider-code-redeemed', ['name' => 'Lim', 'providerName' => 'SafeTrain', 'traineeName' => 'RI Eng', 'code' => 'SBT-1', 'packageName' => 'Starter',
                'startDate' => '14 Dec 2026', 'endDate' => '13 Dec 2027', 'codesLeft' => 1, 'traineeUrl' => "$u/t/2"], ['SBT-1', '1 activation code</strong> left']],
            'case issued' => ['case-issued', ['contractorName' => 'Jaya', 'mainCompanyName' => 'Mega Build', 'caseType' => 'NC', 'caseNo' => 'NC-0128', 'projectName' => 'Menara',
                'location' => null, 'issuedAt' => '14 Dec 2026', 'issuedBy' => null, 'dueDate' => null, 'finding' => "Guardrail missing <b>now</b>", 'caseUrl' => "$u/c"],
                ['Non-Conformance (NC)', 'NC-0128', 'Guardrail missing &lt;b&gt;now&lt;/b&gt;']],
            'case responded' => ['case-responded', ['name' => 'Nurul', 'contractorName' => 'Jaya', 'caseType' => 'CC', 'caseNo' => 'CC-0003', 'projectName' => 'Menara',
                'issuedAt' => '14 Dec 2026', 'respondedAt' => '15 Dec 2026', 'photoCount' => 2, 'finding' => 'Dust', 'response' => 'Cleaned', 'caseUrl' => "$u/r"],
                ['Client Complaint (CC)', 'Cleaned']],
            'review digest' => ['review-digest', ['name' => 'Nurul', 'companyName' => 'Mega Build', 'roleName' => 'Supervisor', 'action' => 'verify', 'total' => 3, 'overdue' => null,
                'items' => [['label' => 'Incidents', 'count' => 3, 'url' => "$u/review/incidents"]], 'reviewUrl' => "$u/review/dashboard"], ['3 items are waiting', 'Incidents']],
            'contractor staff pending' => ['contractor-staff-pending', ['name' => 'Nurul', 'total' => 4, 'reviewUrl' => "$u/review/staff-approval"], ['Workers waiting for approval', '>4<']],
            'incident' => ['incident-reported', ['name' => 'Nurul', 'companyName' => 'Mega Build', 'incidentType' => 'Near miss', 'injury' => null, 'occurredAt' => '14 Dec 2026',
                'projectName' => 'Menara', 'location' => null, 'contractorName' => null, 'reportedBy' => 'Ahmad', 'lti' => null, 'description' => 'Coupler fell',
                'immediateAction' => null, 'incidentUrl' => "$u/review/incidents/7"], ['Near miss', 'Coupler fell']],
        ];
    }

    /** @dataProvider templates */
    public function test_template_renders_in_the_standard_layout(string $template, array $data, array $expected): void
    {
        $html = (new TemplateMail('Subject', $template, $data))->render();

        $this->assertStringContainsString('SAFETY BUDDY', $html);
        $this->assertStringContainsString('Safety Buddy Team', $html);
        $this->assertStringContainsString('data:image/png;base64,', $html, 'the logo is part of the email');
        foreach ($expected as $text) {
            $this->assertStringContainsString($text, $html);
        }
    }

    public function test_the_verification_email_uses_the_standard_template(): void
    {
        $user = new \App\Models\User(['name' => 'Siti', 'email' => 'siti@example.com']);
        $user->id = 5;
        $mail = (new \Illuminate\Auth\Notifications\VerifyEmail)->toMail($user);

        $this->assertSame('Verify your email address', $mail->subject);
        $this->assertSame('emails.verify-email', $mail->view);
        $this->assertSame('Siti', $mail->viewData['name']);
        $this->assertStringContainsString('verify-email', $mail->viewData['verifyUrl']);
    }
}
