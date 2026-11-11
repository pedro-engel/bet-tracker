import EntityDeleteValidation from '../../business-rules/entity-delete-validation';

const ValidateDeleteTeamHandler = {
  // Delegates team delete validation to the business rule
  async validate(id: string): Promise<void> {
    await EntityDeleteValidation.validateTeamDelete(id);
  },
};

export default ValidateDeleteTeamHandler;
