import { requireOwner } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const owner = await requireOwner(req);
  if (owner instanceof Response) return owner;

  const payload = await req.json() as {
    report_id?: string;
    reviewed_title?: string;
    reviewed_description?: string;
  };

  if (!payload.report_id || !payload.reviewed_title?.trim() || !payload.reviewed_description?.trim()) {
    return errorResponse('report_id, reviewed_title, and reviewed_description are required');
  }

  const { data: report } = await owner.service
    .from('monthly_reports')
    .select('id, status, current_version_id, user_id')
    .eq('id', payload.report_id)
    .eq('user_id', owner.user.id)
    .maybeSingle();

  if (!report || report.status !== 'awaiting_review' || !report.current_version_id) {
    return errorResponse('Only the current awaiting-review version can be edited', 409);
  }

  const updated = await owner.service
    .from('monthly_report_versions')
    .update({
      reviewed_title: payload.reviewed_title.trim(),
      reviewed_description: payload.reviewed_description.trim(),
    })
    .eq('id', report.current_version_id)
    .eq('report_id', report.id)
    .select('id, reviewed_title, reviewed_description')
    .single();

  if (updated.error || !updated.data) {
    return errorResponse(updated.error?.message ?? 'Could not update review', 500);
  }

  return jsonResponse({ version: updated.data });
});
