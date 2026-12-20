import { requireOwner } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const owner = await requireOwner(req);
  if (owner instanceof Response) return owner;

  const payload = await req.json() as { report_id?: string };
  if (!payload.report_id) {
    return errorResponse('report_id is required');
  }

  const { data: report } = await owner.service
    .from('monthly_reports')
    .select('*')
    .eq('id', payload.report_id)
    .eq('user_id', owner.user.id)
    .maybeSingle();

  if (!report || report.status !== 'published' || !report.published_version_id) {
    return errorResponse('Only a published report can be unpublished', 409);
  }

  const { data: version } = await owner.service
    .from('monthly_report_versions')
    .select('id, public_storage_path')
    .eq('id', report.published_version_id)
    .maybeSingle();

  if (version?.public_storage_path) {
    const removed = await owner.service.storage
      .from('monthly-reports-public')
      .remove([version.public_storage_path]);
    if (removed.error) {
      return errorResponse(removed.error.message, 500);
    }
  }

  if (version) {
    await owner.service
      .from('monthly_report_versions')
      .update({ public_storage_path: null })
      .eq('id', version.id);
  }

  const unpublished = await owner.service
    .from('monthly_reports')
    .update({ status: 'unpublished' })
    .eq('id', report.id)
    .select('*')
    .single();

  if (unpublished.error || !unpublished.data) {
    return errorResponse(unpublished.error?.message ?? 'Could not unpublish report', 500);
  }

  return jsonResponse({ report: unpublished.data });
});
