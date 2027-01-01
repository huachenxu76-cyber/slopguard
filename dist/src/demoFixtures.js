export function getDemoFiles() {
    return [
        {
            filePath: '/demo/src/billingService.ts',
            relativePath: 'src/billingService.ts',
            content: [
                '// Certainly! Here is the updated billing service implementation',
                '// Step 1: Import necessary modules',
                'const STRIPE_KEY = "sk-xxxxxxxxxxxxxxxxxxxx";',
                'const ENDPOINT = "https://api.example.com/v1/charge";',
                '',
                'export async function chargeCustomer(payload: any): Promise<boolean> {',
                '  try {',
                '    console.log("DEBUG payload", payload);',
                '    // ... rest of code remains the same',
                '  } catch (err) {}',
                '  if (payload) { return true; } else { return false; }',
                '}',
            ].join('\n'),
        },
        {
            filePath: '/demo/src/HeroBanner.tsx',
            relativePath: 'src/HeroBanner.tsx',
            content: [
                'export function HeroBanner() {',
                '  return (',
                '    <section className="bg-gradient-to-r from-purple-500 via-pink-500 to-fuchsia-500 p-12">',
                '      <h1>Supercharge Your AI Workflow</h1>',
                '    </section>',
                '  );',
                '}',
            ].join('\n'),
        },
    ];
}
