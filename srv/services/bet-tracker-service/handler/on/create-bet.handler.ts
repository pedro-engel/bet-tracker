import BetCreation from '../../business-rules/bet-creation';
import OwnershipAuthorization from '../../business-rules/ownership-authorization';

type AuthContext = { userId: string | null; isAdmin: boolean };

const OnCreateBetHandler = {
  // Derives ownership from the authenticated user rather than trusting the
  // payload, and verifies the target bankroll belongs to that user.
  async create(data: any, auth: AuthContext): Promise<unknown> {
    // Non-admins always own the bet they create; ignore any userID in the payload
    const effectiveUserId = auth.isAdmin ? (data.userID ?? auth.userId) : auth.userId;
    await OwnershipAuthorization.assertBankrollOwner(data.bankrollID, auth.userId, auth.isAdmin);
    return BetCreation.create({ ...data, userID: effectiveUserId });
  },
};
export default OnCreateBetHandler;
