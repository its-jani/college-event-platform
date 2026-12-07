terraform {
  backend "s3" {
    bucket         = "college-event-platform-tfstate-h177xv"
    key            = "live/terraform.tfstate"
    region         = "ap-southeast-2"
    dynamodb_table = "college-event-platform-tflocks"
    encrypt        = true
  }
}
