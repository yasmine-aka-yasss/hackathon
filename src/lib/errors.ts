/** Friendly, actionable messages for Supabase Auth, Postgres RPC and app errors. */

export interface FriendlyError {
  message: string;
  hint?: string;
}

type Rule = {
  match: RegExp;
  message: string;
  hint?: string;
};

const RULES: Rule[] = [
  {
    match: /email not confirmed|email_confirmed|confirm your email/i,
    message: "Your email address hasn't been confirmed yet.",
    hint: "Open the confirmation email we sent you (check spam too), then try signing in again.",
  },
  {
    match: /invalid login credentials/i,
    message: "That email and password don't match an account.",
    hint: "Use the exact email you signed up or were invited with. Passwords must be at least 8 characters. Teammates can only sign in after their leader invites them.",
  },
  {
    match: /user already registered|already registered|already exists/i,
    message: "This email is already associated with an account. Please sign in instead.",
    hint: "Sign in at /login instead. If you forgot your password, ask an organizer to reset it.",
  },
  {
    match: /password should be at least|password is too short|weak password|password.*characters/i,
    message: "Your password is too short or too weak.",
    hint: "Choose a password with at least 8 characters.",
  },
  {
    match: /over_email_send_rate_limit|rate limit|too many requests/i,
    message: "Too many attempts in a short time.",
    hint: "Wait a few minutes before trying again.",
  },
  {
    match: /email_blacklist|blacklist|blocked from signing|blocked from registering/i,
    message: "This email address has been blocked by an administrator.",
    hint: "Contact the CyberTrace organizers if you believe this is a mistake.",
  },
  {
    match: /admins cannot create teams/i,
    message: "Admin accounts can't create or join a team.",
    hint: "Sign in with a separate team-leader account to register a team.",
  },
  {
    match: /already belong to a team|already belongs to another team/i,
    message: "That email already belongs to a team.",
    hint: "Each participant can be in only one team. Use a different email, or ask the organizers to remove them from their current team first.",
  },
  {
    match: /teams_name_key|team name must be between/i,
    message: "That team name is already taken.",
    hint: "Team names are unique and must be 2–60 characters. Choose another name.",
  },
  {
    match: /team size must be between 2 and 5/i,
    message: "A team must have 2 to 5 members (leader included).",
    hint: "Add at least 1 and at most 4 teammate emails.",
  },
  {
    match: /team size cannot exceed 5/i,
    message: "This team has reached its maximum capacity.",
    hint: "A team can have at most 5 members including the leader. Remove a member before inviting someone new.",
  },
  {
    match: /team size must be at least 2/i,
    message: "A team needs at least 2 members.",
    hint: "Invite at least one teammate before removing anyone else.",
  },
  {
    match: /pending invitation.*already|invitations_one_pending_per_email/i,
    message: "An invitation is already pending for that email.",
    hint: "Cancel the pending invitation below, then invite them again.",
  },
  {
    match: /only the team leader can/i,
    message: "Only the team leader can make that change.",
    hint: "Ask your team's leader to do this for you.",
  },
  {
    match: /the leader cannot be removed/i,
    message: "The team leader cannot be removed.",
    hint: "Only non-leader members can be removed from a team.",
  },
  {
    match: /member not found in this team/i,
    message: "That person is no longer on your team.",
    hint: "Refresh the page to see the current roster.",
  },
  {
    match: /pending invitation not found/i,
    message: "That pending invitation no longer exists.",
    hint: "Refresh the page to see current invitations.",
  },
  {
    match: /registration.*closed/i,
    message: "Registration is currently closed.",
    hint: "Contact the CyberTrace organizers if you think this is a mistake.",
  },
  {
    match: /topic has not been revealed|topic.*not.*published/i,
    message: "The project topic hasn't been revealed yet.",
    hint: "Check the countdown on the Project page and come back after the reveal time.",
  },
  {
    match: /submission deadline has passed/i,
    message: "The submission deadline has passed.",
    hint: "Submissions are locked. Contact the organizers if you need help.",
  },
  {
    match: /permission denied|insufficient_privilege|admin access required/i,
    message: "You don't have permission to do that.",
    hint: "Sign in again with the right account, or contact the organizers if the problem persists.",
  },
  {
    match: /invalid email|invalid input syntax|valid email/i,
    message: "Please enter a valid email address.",
    hint: "Teammates must be invited using the exact email they will sign in with.",
  },
  {
    match: /this email has not been invited|not been invited to any team/i,
    message: "This email has not been registered by a team leader.",
    hint: "Ask your team leader to add your email address before you sign up.",
  },
  {
    match: /team has reached its maximum capacity/i,
    message: "This team has reached its maximum capacity.",
    hint: "A team can have at most 5 members including the leader.",
  },
  {
    match: /no team was found|team not found/i,
    message: "No team was found with these details.",
    hint: "Check the team name and code, or ask your team leader for the correct information.",
  },
  {
    match: /administrator account|admin_only/i,
    message: "This account is an administrator.",
    hint: "Use the administrator sign-in page at /admin/login instead.",
  },
  {
    match: /participant account|member_not_admin/i,
    message: "This page is for administrators only.",
    hint: "Use the participant sign-in page at /login instead.",
  },
  {
    match: /missing information|required field|field is required/i,
    message: "Missing required information.",
    hint: "Fill in all required fields before submitting.",
  },
  {
    match: /incorrect password|password.*requirements|at least 8 characters/i,
    message: "Incorrect password.",
    hint: "Passwords must be at least 8 characters long.",
  },
  {
    match: /duplicate team name|team name.*taken/i,
    message: "That team name is already taken.",
    hint: "Team names are unique. Choose another name.",
  },
];

const FALLBACK: FriendlyError = {
  message: "We couldn't complete that request.",
  hint: "Check your details and try again. If it keeps failing, contact the CyberTrace organizers.",
};

export function friendlyError(error: unknown): FriendlyError {
  const raw = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const match = RULES.find((rule) => rule.match.test(raw));
  return match ? { message: match.message, hint: match.hint } : FALLBACK;
}
