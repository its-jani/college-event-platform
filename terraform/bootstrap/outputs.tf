output "state_bucket_name" {
  description = "Name of the S3 bucket storing Terraform state"
  value       = aws_s3_bucket.tf_state.bucket
}

output "dynamodb_table_name" {
  description = "Name of the DynamoDB table for Terraform state locking"
  value       = aws_dynamodb_table.tf_locks.name
}

output "aws_region" {
  description = "AWS region used for bootstrap resources"
  value       = var.aws_region
}
