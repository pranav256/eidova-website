export function GET() {
  return Response.json({ status: 'ok', application: 'eidova-website', framework: 'nextjs' }, { headers: { 'Cache-Control': 'no-store' } });
}
